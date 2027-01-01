import { useContext } from 'react'
import type { AnswerFormat, GroupDto, QuestionType, SectionDto, Skill } from '../../shared/api/types'
import { QUESTION_TYPE_NAMES, questionRange } from '../../shared/config/labels'
import { SelectField, TextAreaField, TextField } from '../../shared/ui/Field'
import {
  AddButton,
  CheckField,
  NumberField,
  OptionsEditor,
  Place,
  type FieldErrors,
} from './editor-parts'
import { removeAt, replaceAt } from './lists'
import { PlaceTargetContext } from './place-target'
import { QuestionEditor } from './QuestionEditor'
import { changeType, newQuestion } from './test-form'
import { FORMAT_NAMES, needsImage, optionOwner, TYPE_RULES, typesFor } from './type-rules'

type Props = {
  id: string
  skill: Skill
  section: SectionDto
  group: GroupDto
  nextNumber: number
  errors: FieldErrors
  onChange: (group: GroupDto) => void
  onRemove: () => void
}

export function GroupEditor({ id, skill, section, group: g, nextNumber, errors, onChange, onRemove }: Props) {
  const set = (change: Partial<GroupDto>) => onChange({ ...g, ...change })
  const { goTo } = useContext(PlaceTargetContext)
  const range = questionRange(g.questions.map((q) => q.number))
  const last = g.questions.at(-1)?.number
  const hasTemplate = g.questionType.endsWith('COMPLETION') || g.template !== null

  return (
    <Place id={id} title={`${range}: ${QUESTION_TYPE_NAMES[g.questionType]}`} onRemove={onRemove}>
      <div className="grid gap-5 sm:grid-cols-2">
        <SelectField
          label="Question type"
          value={g.questionType}
          error={errors('questionType')}
          onChange={(e) => onChange(changeType(g, { questionType: e.target.value as QuestionType }, skill))}
        >
          {typesFor(skill).map((type) => (
            <option key={type} value={type}>
              {QUESTION_TYPE_NAMES[type]}
            </option>
          ))}
        </SelectField>
        <SelectField
          label="Answer format"
          value={g.answerFormat}
          error={errors('answerFormat')}
          onChange={(e) => onChange(changeType(g, { answerFormat: e.target.value as AnswerFormat }, skill))}
        >
          {TYPE_RULES[g.questionType].formats.map((format) => (
            <option key={format} value={format}>
              {FORMAT_NAMES[format]}
            </option>
          ))}
        </SelectField>
      </div>
      <TextAreaField
        label="Instructions"
        rows={2}
        maxLength={5000}
        value={g.instructions ?? ''}
        error={errors('instructions')}
        onChange={(e) => set({ instructions: e.target.value })}
      />
      {g.answerFormat === 'TEXT' && (
        <div className="grid items-end gap-5 sm:grid-cols-2">
          <NumberField
            label="Most words allowed"
            max={10}
            value={g.maxWords}
            error={errors('maxWords')}
            onChange={(maxWords) => set({ maxWords })}
          />
          <CheckField
            label="A number is also allowed"
            checked={g.numberAllowed}
            onChange={(numberAllowed) => set({ numberAllowed })}
          />
        </div>
      )}
      {hasTemplate && (
        <TextAreaField
          label="Template"
          hint="Write gaps as {{14}} and tables in Markdown. Leave empty if each question has its own text."
          rows={5}
          maxLength={20000}
          className="font-mono text-body-sm"
          value={g.template ?? ''}
          error={errors('template')}
          onChange={(e) => set({ template: e.target.value })}
        />
      )}
      <TextField
        label={needsImage(g.questionType) ? 'Image link (required)' : 'Image link'}
        type="url"
        maxLength={500}
        value={g.imageUrl ?? ''}
        error={errors('imageUrl')}
        onChange={(e) => set({ imageUrl: e.target.value })}
      />
      {skill === 'LISTENING' && (
        <div className="grid gap-5 sm:grid-cols-2">
          <NumberField
            label="Recording starts at (seconds, optional)"
            value={g.audioStart}
            error={errors('audioStart')}
            onChange={(audioStart) => set({ audioStart })}
          />
          <NumberField
            label="Recording ends at (seconds, optional)"
            value={g.audioEnd}
            error={errors('audioEnd')}
            onChange={(audioEnd) => set({ audioEnd })}
          />
        </div>
      )}
      {optionOwner(g) === 'group' && (
        <>
          <OptionsEditor options={g.options} type={g.questionType} onChange={(options) => set({ options })} />
          <CheckField
            label="An option can be the answer more than once"
            checked={g.optionReuse}
            onChange={(optionReuse) => set({ optionReuse })}
          />
        </>
      )}
      {g.answerFormat === 'MULTI_CHOICE' && (
        <p className="text-body-sm text-muted">
          Add one question for each correct letter, and write the question text on the first.
        </p>
      )}

      <div className="space-y-3">
        <h4 className="font-semibold">Questions</h4>
        {g.questions.map((q, i) => (
          <QuestionEditor
            key={i}
            id={`${id}-${i}`}
            skill={skill}
            section={section}
            group={g}
            question={q}
            errors={(field) => errors(`questions[${i}].${field}`)}
            onChange={(question) => set({ questions: replaceAt(g.questions, i, question) })}
            onRemove={() => set({ questions: removeAt(g.questions, i) })}
          />
        ))}
        <AddButton
          onClick={() => {
            const number = last === undefined ? nextNumber : Math.min(40, last + 1)
            set({ questions: [...g.questions, newQuestion(number, g, skill)] })
            goTo(`${id}-${g.questions.length}`)
          }}
        >
          Add question
        </AddButton>
      </div>
    </Place>
  )
}
