import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { ArrowDown, ArrowUp, Trash2 } from 'lucide-react'
import { Link, useParams } from 'react-router'
import { ApiError } from '../../shared/api/client'
import type { Word } from '../../shared/api/types'
import { createWord, deleteWord, getAdminWord, updateWord } from '../../shared/api/vocabulary-admin'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { SelectField, TextAreaField, TextField } from '../../shared/ui/Field'
import { Page } from '../../shared/ui/Page'
import { ErrorState, Loading } from '../../shared/ui/States'
import { AddButton } from '../admin/editor-parts'
import { moveTo, removeAt, replaceAt } from '../admin/lists'
import { useUnsavedChanges } from '../admin/useUnsavedChanges'
import { PARTS_OF_SPEECH } from '../vocabulary/labels'
import { changeError, useRefreshAdminVocabulary } from './shared'
import { EMPTY_MEANING, EMPTY_WORD, toWordForm, toWordRequest, type MeaningForm, type WordForm } from './word-form'

const LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1', 'C2']
const MAX_MEANINGS = 30

export function AdminWordPage() {
  const { id } = useParams()
  const word = useQuery({
    queryKey: ['admin-word', Number(id)],
    queryFn: () => getAdminWord(Number(id)),
    enabled: id !== undefined,
    // Always loaded again when the page opens, and never while someone is typing.
    staleTime: Infinity,
    gcTime: 0,
  })
  if (id === undefined) return <Editor key="new" existing={null} />
  if (word.isPending) return <Loading />
  if (word.isError) return <ErrorState error={word.error} onRetry={() => void word.refetch()} />
  return <Editor key={id} existing={word.data} />
}

function Editor({ existing }: { existing: Word | null }) {
  const refresh = useRefreshAdminVocabulary()
  const [form, setForm] = useState<WordForm>(() => (existing ? toWordForm(existing) : EMPTY_WORD))
  const [saved, setSaved] = useState(() => JSON.stringify(form))
  const [deleting, setDeleting] = useState(false)
  const [moved, setMoved] = useState('')
  const dirty = JSON.stringify(form) !== saved
  const { go, dialog } = useUnsavedChanges(dirty)

  const save = useMutation({
    mutationFn: () => (existing ? updateWord(existing.id, toWordRequest(form)) : createWord(toWordRequest(form))),
    onSuccess: async (word) => {
      setSaved(JSON.stringify(form))
      void refresh()
      if (!existing) await go(`/admin/words/${word.id}`, true)
    },
  })
  const remove = useMutation({
    mutationFn: () => deleteWord(existing!.id),
    onSuccess: async () => {
      await go('/admin/words', true)
      void refresh()
    },
  })

  const errors = save.error instanceof ApiError ? save.error.fieldErrors : {}
  const change = (changes: Partial<WordForm>) => setForm({ ...form, ...changes })

  function moveMeaning(from: number, to: number) {
    change({ meanings: moveTo(form.meanings, from, to) })
    setMoved(`Meaning ${from + 1} is now meaning ${to + 1}`)
  }

  return (
    <Page
      title={existing ? existing.word : 'New word'}
      intro={existing && 'Changes are seen at once by every student who saved this word.'}
      actions={
        existing && (
          <Button variant="outline" onClick={() => setDeleting(true)}>
            Delete
          </Button>
        )
      }
    >
      <Link to="/admin/words" className="text-body-sm underline">
        All words
      </Link>
      {save.error && <Alert className="mt-6">Not saved. {changeError(save.error)}</Alert>}
      <form
        className="mt-6 max-w-3xl space-y-8"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate()
        }}
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <TextField
            label="Word or phrase"
            required
            maxLength={100}
            value={form.word}
            error={errors.word}
            onChange={(e) => change({ word: e.target.value })}
          />
          <SelectField
            label="Part of speech"
            required
            value={form.partOfSpeech}
            error={errors.partOfSpeech}
            onChange={(e) => change({ partOfSpeech: e.target.value as WordForm['partOfSpeech'] })}
          >
            <option value="">Choose one</option>
            {Object.entries(PARTS_OF_SPEECH).map(([value, name]) => (
              <option key={value} value={value}>
                {name}
              </option>
            ))}
          </SelectField>
          <TextField
            label="Pronunciation (IPA)"
            hint="Optional"
            maxLength={100}
            value={form.ipa}
            error={errors.ipa}
            onChange={(e) => change({ ipa: e.target.value })}
          />
          <SelectField
            label="CEFR level"
            hint="Optional"
            value={form.cefrLevel}
            error={errors.cefrLevel}
            onChange={(e) => change({ cefrLevel: e.target.value as WordForm['cefrLevel'] })}
          >
            <option value="">Not set</option>
            {LEVELS.map((level) => (
              <option key={level}>{level}</option>
            ))}
          </SelectField>
          <div className="sm:col-span-2">
            <TextField
              label="Audio link"
              hint="Optional. Starts with http:// or https://"
              type="url"
              maxLength={500}
              value={form.audioUrl}
              error={errors.audioUrl}
              onChange={(e) => change({ audioUrl: e.target.value })}
            />
          </div>
        </div>

        {form.meanings.map((meaning, i) => (
          <MeaningFields
            key={i}
            number={i + 1}
            count={form.meanings.length}
            meaning={meaning}
            // "synonyms[2]" belongs to "synonyms"
            error={(field) => Object.entries(errors).find(([path]) => path.startsWith(`meanings[${i}].${field}`))?.[1]}
            onChange={(next) => change({ meanings: replaceAt(form.meanings, i, next) })}
            onMove={(by) => moveMeaning(i, i + by)}
            onRemove={() => change({ meanings: removeAt(form.meanings, i) })}
          />
        ))}
        <p role="status" className="sr-only">
          {moved}
        </p>
        {form.meanings.length < MAX_MEANINGS && (
          <AddButton onClick={() => change({ meanings: [...form.meanings, EMPTY_MEANING] })}>Add meaning</AddButton>
        )}
        <div className="sticky bottom-0 flex items-center justify-end gap-4 border-t border-line bg-surface py-4">
          <p role="status" className="text-body-sm">
            {save.isPending ? 'Saving' : dirty ? 'Unsaved changes' : save.isSuccess ? 'Saved' : ''}
          </p>
          <Button type="submit" loading={save.isPending}>
            Save word
          </Button>
        </div>
      </form>
      {deleting && existing && (
        <ConfirmDialog
          title={`Delete “${existing.word}”?`}
          confirmLabel="Delete word"
          danger
          busy={remove.isPending}
          error={remove.error && changeError(remove.error)}
          onConfirm={() => remove.mutate()}
          onClose={() => setDeleting(false)}
        >
          <p>It is also removed from every deck. This cannot be undone. A word that a student has saved cannot be deleted.</p>
        </ConfirmDialog>
      )}
      {dialog}
    </Page>
  )
}

type MeaningProps = {
  number: number
  count: number
  meaning: MeaningForm
  error: (field: keyof MeaningForm) => string | undefined
  onChange: (meaning: MeaningForm) => void
  onMove: (by: 1 | -1) => void
  onRemove: () => void
}

function MeaningFields({ number, count, meaning, error, onChange, onMove, onRemove }: MeaningProps) {
  const field = (name: keyof MeaningForm) => ({
    value: meaning[name],
    error: error(name),
    onChange: (e: { target: { value: string } }) => onChange({ ...meaning, [name]: e.target.value }),
  })
  return (
    <fieldset className="space-y-5 border border-line bg-panel p-5">
      <legend className="px-2 font-semibold">Meaning {number}</legend>
      <TextAreaField label="Definition" required rows={2} maxLength={1000} {...field('definition')} />
      <TextAreaField label="Vietnamese meaning" hint="Optional" lang="vi" rows={2} maxLength={1000} {...field('meaningVi')} />
      <TextAreaField label="Example" hint="Optional" rows={2} maxLength={1000} {...field('example')} />
      <div className="grid gap-5 sm:grid-cols-2">
        <TextAreaField label="Synonyms" hint="Optional. One on each line, up to 30" {...field('synonyms')} />
        <TextAreaField label="Antonyms" hint="Optional. One on each line, up to 30" {...field('antonyms')} />
      </div>
      {count > 1 && (
        <div className="flex flex-wrap gap-3">
          <Button variant="outline" size="sm" disabled={number === 1} aria-label={`Move meaning ${number} up`} onClick={() => onMove(-1)}>
            <ArrowUp className="size-4" aria-hidden /> Up
          </Button>
          <Button variant="outline" size="sm" disabled={number === count} aria-label={`Move meaning ${number} down`} onClick={() => onMove(1)}>
            <ArrowDown className="size-4" aria-hidden /> Down
          </Button>
          <Button variant="outline" size="sm" aria-label={`Remove meaning ${number}`} onClick={onRemove}>
            <Trash2 className="size-4" aria-hidden /> Remove
          </Button>
        </div>
      )}
    </fieldset>
  )
}
