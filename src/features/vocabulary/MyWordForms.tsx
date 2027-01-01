import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { ApiError, errorMessage } from '../../shared/api/client'
import type { MyWord } from '../../shared/api/types'
import { editMyWord, removeMyWord } from '../../shared/api/vocabulary'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { NoteFields } from './NoteFields'
import { useRefreshVocabulary } from './queries'

/** Edits the note and the sentence. Both are always sent, because the API replaces both. */
export function NoteForm({ saved, onDone }: { saved: MyWord; onDone?: () => void }) {
  const refresh = useRefreshVocabulary()
  const [value, setValue] = useState({ note: saved.note ?? '', context: saved.context ?? '' })
  const edit = useMutation({
    mutationFn: () => editMyWord(saved.id, { note: value.note || null, context: value.context || null }),
    onSuccess: async () => {
      await refresh()
      onDone?.()
    },
  })
  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault()
        edit.mutate()
      }}
    >
      {edit.error && <Alert>{errorMessage(edit.error)}</Alert>}
      <NoteFields
        value={value}
        onChange={(next) => {
          setValue(next)
          edit.reset()
        }}
        errors={edit.error instanceof ApiError ? edit.error.fieldErrors : {}}
      />
      <div className="flex items-center gap-4">
        <Button type="submit" loading={edit.isPending}>
          Save changes
        </Button>
        <p role="status" className="text-body-sm">
          {edit.isSuccess && 'Changes saved.'}
        </p>
      </div>
    </form>
  )
}

type RemoveProps = { saved: MyWord; onRemoved?: () => void; onClose: () => void }

export function RemoveWordDialog({ saved, onRemoved, onClose }: RemoveProps) {
  const refresh = useRefreshVocabulary()
  const remove = useMutation({
    mutationFn: () => removeMyWord(saved.id),
    onSuccess: async () => {
      onRemoved?.()
      onClose()
      await refresh()
    },
  })
  return (
    <ConfirmDialog
      title={`Remove “${saved.word.word}”?`}
      confirmLabel="Remove word"
      danger
      busy={remove.isPending}
      error={remove.error && errorMessage(remove.error)}
      onConfirm={() => remove.mutate()}
      onClose={onClose}
    >
      <p>Your note and the whole review history of this word are deleted too. This cannot be undone.</p>
    </ConfirmDialog>
  )
}
