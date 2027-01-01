import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Check } from 'lucide-react'
import { errorMessage } from '../../shared/api/client'
import { saveWord } from '../../shared/api/endpoints'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { isWord, lookUp } from './lookup'

type Props = { text: string; context: string; sectionId: number }

/** Finds the selected word in the dictionary and saves it with the sentence around it. */
export function AddToVocabulary({ text, context, sectionId }: Props) {
  const client = useQueryClient()
  const key = ['dictionary', text]
  const words = useQuery({ queryKey: key, queryFn: () => lookUp(text), enabled: isWord(text) })
  const save = useMutation({
    mutationFn: (wordId: number) => saveWord({ wordId, note: null, context: context.slice(0, 500), sectionId }),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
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
            <div>
              <p>
                <strong>{word.word}</strong>{' '}
                <span className="text-muted">{word.partOfSpeech.toLowerCase().replaceAll('_', ' ')}</span>
              </p>
              <p>{word.meanings[0]?.definition}</p>
              {word.meanings[0]?.meaningVi && <p lang="vi" className="text-muted">{word.meanings[0].meaningVi}</p>}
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
    </div>
  )
}
