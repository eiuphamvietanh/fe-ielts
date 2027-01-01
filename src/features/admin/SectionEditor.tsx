import { useContext } from 'react'
import type { SectionDto, Skill } from '../../shared/api/types'
import { skillInfo } from '../../shared/config/skills'
import { Button } from '../../shared/ui/Button'
import { TextAreaField, TextField } from '../../shared/ui/Field'
import { AddButton, Place, type FieldErrors } from './editor-parts'
import { GroupEditor } from './GroupEditor'
import { removeAt, replaceAt } from './lists'
import { PlaceTargetContext } from './place-target'
import { newGroup } from './test-form'

type Props = {
  id: string
  index: number
  skill: Skill
  section: SectionDto
  nextNumber: number
  errors: FieldErrors
  onChange: (section: SectionDto) => void
  onRemove: () => void
}

export function SectionEditor({ id, index, skill, section: s, nextNumber, errors, onChange, onRemove }: Props) {
  const set = (change: Partial<SectionDto>) => onChange({ ...s, ...change })
  const { goTo } = useContext(PlaceTargetContext)
  const name = `${skillInfo(skill).partName} ${index + 1}`

  return (
    <Place id={id} title={s.title ? `${name}: ${s.title}` : name} onRemove={onRemove}>
      <TextField
        label="Title"
        maxLength={200}
        value={s.title ?? ''}
        error={errors('title')}
        onChange={(e) => set({ title: e.target.value })}
      />
      {skill === 'LISTENING' ? (
        <>
          <TextField
            label="Recording link"
            type="url"
            hint="An MP3 or AAC (.m4a) file plays in every browser and on phones."
            maxLength={500}
            value={s.audioUrl ?? ''}
            error={errors('audioUrl')}
            onChange={(e) => set({ audioUrl: e.target.value })}
          />
          <TextAreaField
            label="Transcript"
            rows={8}
            maxLength={50000}
            value={s.transcript ?? ''}
            error={errors('transcript')}
            onChange={(e) => set({ transcript: e.target.value })}
          />
        </>
      ) : (
        <div className="space-y-4">
          <h3 className="font-semibold">Passage</h3>
          {s.paragraphs.map((p, i) => (
            <div key={i} className="grid items-start gap-3 sm:grid-cols-[6rem_1fr_auto]">
              <TextField
                label={`Label ${i + 1}`}
                maxLength={5}
                value={p.label ?? ''}
                error={errors(`paragraphs[${i}].label`)}
                onChange={(e) => set({ paragraphs: replaceAt(s.paragraphs, i, { ...p, label: e.target.value }) })}
              />
              <TextAreaField
                label={`Paragraph ${i + 1}`}
                rows={4}
                maxLength={20000}
                value={p.text ?? ''}
                error={errors(`paragraphs[${i}].text`)}
                onChange={(e) => set({ paragraphs: replaceAt(s.paragraphs, i, { ...p, text: e.target.value }) })}
              />
              <Button
                variant="outline"
                size="sm"
                className="sm:mt-7"
                aria-label={`Remove paragraph ${i + 1}`}
                onClick={() => set({ paragraphs: removeAt(s.paragraphs, i) })}
              >
                Remove
              </Button>
            </div>
          ))}
          <AddButton
            onClick={() =>
              set({
                paragraphs: [...s.paragraphs, { label: String.fromCharCode(65 + (s.paragraphs.length % 26)), text: '' }],
              })
            }
          >
            Add paragraph
          </AddButton>
        </div>
      )}

      <div className="space-y-3">
        <h3 className="font-semibold">Question groups</h3>
        {s.groups.map((group, i) => (
          <GroupEditor
            key={i}
            id={`${id}-${i}`}
            skill={skill}
            section={s}
            group={group}
            nextNumber={nextNumber}
            errors={(field) => errors(`groups[${i}].${field}`)}
            onChange={(next) => set({ groups: replaceAt(s.groups, i, next) })}
            onRemove={() => set({ groups: removeAt(s.groups, i) })}
          />
        ))}
        <AddButton
          onClick={() => {
            set({ groups: [...s.groups, newGroup(skill, nextNumber)] })
            goTo(`${id}-${s.groups.length}`)
          }}
        >
          Add question group
        </AddButton>
      </div>
    </Place>
  )
}
