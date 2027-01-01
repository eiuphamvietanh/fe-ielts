import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Check } from 'lucide-react'
import { errorMessage } from '../../shared/api/client'
import { saveWord } from '../../shared/api/vocabulary'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { isWord, lookUp } from './lookup'
import { useRefreshVocabulary } from './queries'
import { FirstMeaning, WordFacts } from './WordParts'

type Props = { text: string; context: string; sectionId: number }

/** Finds the selected word in the dictionary and saves it with the sentence around it. */
export function AddToVocabulary({ text, context, sectionId }: Props) {
  const refresh = useRefreshVocabulary()
  const [note, setNote] = useState('')
  const words = useQuery({ queryKey: ['vocabulary', 'lookup', text], queryFn: () => lookUp(text), enabled: isWord(text) })
  const save = useMutation({
    mutationFn: (wordId: number) => saveWord({ wordId, note: note || null, context: context.slice(0, 500), sectionId }),
    onSettled: () => refresh(),
  })

  if (!isWord(text)) return <p>Select one word or a short phrase to save it.</p>
  if (words.isPending) return <p role="status">Looking up “{text}”…</p>
  if (words.isError) return <Alert>{errorMessage(words.error)}</Alert>
  if (words.data.length === 0) return <p role="status">“{text}” is not in the dictionary yet, so it cannot be saved.</p>
  return (
    <div className="space-y-3">
      {save.error && <Alert>{errorMessage(save.error)}</Alert>}
      <ul className="max-h-60 space-y-3 overflow-y-auto">
        {words.data.map(({ word, myWordId }) => (
          <li key={word.id} className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="font-bold">{word.word}</p>
              <WordFacts word={word} />
              <FirstMeaning word={word} />
            </div>
            {myWordId !== null ? (
              <p role="status" className="flex shrink-0 items-center gap-1 font-semibold">
                <Check className="size-4" aria-hidden /> Saved
              </p>
            ) : (
              <Button
                size="sm"
                className="shrink-0"
                aria-label={`Save ${word.word}`}
                loading={save.isPending && save.variables === word.id}
                onClick={() => save.mutate(word.id)}
              >
                Save
              </Button>
            )}
          </li>
        ))}
      </ul>
      {words.data.some((item) => item.myWordId === null) && (
        <label className="block">
          Note for your vocabulary (optional)
          <textarea
            rows={2}
            maxLength={1000}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            className="mt-1 block w-full rounded-control border border-input-border bg-input-bg p-2 text-body"
          />
        </label>
      )}
    </div>
  )
}
