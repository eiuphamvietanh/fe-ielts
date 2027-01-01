import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Check } from 'lucide-react'
import { ApiError, errorMessage } from '../../shared/api/client'
import type { StudentWord, Word } from '../../shared/api/types'
import { saveWord } from '../../shared/api/vocabulary'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { Dialog } from '../../shared/ui/Dialog'
import { NoteFields, type NoteAndContext } from './NoteFields'
import { useRefreshVocabulary } from './queries'

/** "Saved", or a button that saves the word with an optional note. */
export function SaveState({ item }: { item: StudentWord }) {
  const [saving, setSaving] = useState(false)
  return (
    <>
      {item.myWordId !== null ? (
        <span className="inline-flex min-h-11 items-center gap-1.5 text-body-sm font-semibold">
          <Check className="size-4" aria-hidden /> Saved
        </span>
      ) : (
        <Button variant="outline" aria-label={`Save “${item.word.word}”`} onClick={() => setSaving(true)}>
          Save
        </Button>
      )}
      {saving && <SaveWordDialog word={item.word} onClose={() => setSaving(false)} />}
    </>
  )
}

function SaveWordDialog({ word, onClose }: { word: Word; onClose: () => void }) {
  const refresh = useRefreshVocabulary()
  const [value, setValue] = useState<NoteAndContext>({ note: '', context: '' })
  const save = useMutation({
    mutationFn: () => saveWord({ wordId: word.id, note: value.note || null, context: value.context || null, sectionId: null }),
    onSuccess: async () => {
      await refresh()
      onClose()
    },
    // It may have been saved in another tab, so show its real state behind the message.
    onError: () => void refresh(),
  })
  return (
    <Dialog title={`Save “${word.word}”`} onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate()
        }}
      >
        {save.error && <Alert>{errorMessage(save.error)}</Alert>}
        <NoteFields value={value} onChange={setValue} errors={save.error instanceof ApiError ? save.error.fieldErrors : {}} />
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={save.isPending}>
            Save word
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
