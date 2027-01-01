import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { errorMessage } from '../../shared/api/client'
import type { DeckSummary, LearnResult } from '../../shared/api/types'
import { learnFromDeck } from '../../shared/api/vocabulary'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { buttonClasses } from '../../shared/ui/button-classes'
import { Dialog } from '../../shared/ui/Dialog'
import { TextField } from '../../shared/ui/Field'
import { words } from './labels'
import { useRefreshVocabulary } from './queries'
import { FirstMeaning, WordFacts } from './WordParts'

export function LearnDialog({ deck, onClose }: { deck: DeckSummary; onClose: () => void }) {
  const refresh = useRefreshVocabulary()
  const [count, setCount] = useState('10')
  const learn = useMutation({
    mutationFn: () => learnFromDeck(deck.id, Number(count)),
    onSuccess: () => void refresh(),
  })
  return (
    <Dialog title={learn.data ? 'Your new words' : 'Learn new words'} onClose={onClose}>
      {learn.data ? (
        <Learned result={learn.data} onClose={onClose} />
      ) : (
        <form
          className="space-y-5"
          onSubmit={(e) => {
            e.preventDefault()
            learn.mutate()
          }}
        >
          <p>
            The next words from <strong>{deck.name}</strong> are added to your list, ready to review.
          </p>
          {learn.error && <Alert>{errorMessage(learn.error)}</Alert>}
          <TextField
            label="How many words?"
            hint="1 to 20"
            type="number"
            inputMode="numeric"
            required
            min={1}
            max={20}
            step={1}
            value={count}
            onChange={(e) => setCount(e.target.value)}
          />
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>
              {learn.error ? 'Close' : 'Cancel'}
            </Button>
            <Button type="submit" loading={learn.isPending}>
              Add words
            </Button>
          </div>
        </form>
      )}
    </Dialog>
  )
}

function Learned({ result, onClose }: { result: LearnResult; onClose: () => void }) {
  return (
    <div className="space-y-5">
      <p role="status">
        {result.added.length === 0
          ? 'You already have every word in this deck.'
          : `${words(result.added.length)} added.`}{' '}
        You can learn {result.remainingToday} more from decks today.
      </p>
      {result.added.length > 0 && (
        <ul className="max-h-[45dvh] divide-y divide-line overflow-y-auto border-y border-line">
          {result.added.map(({ id, word }) => (
            <li key={id} className="py-3">
              <p className="font-display text-title">{word.word}</p>
              <WordFacts word={word} />
              <FirstMeaning word={word} />
            </li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap justify-end gap-3">
        <Button variant="outline" onClick={onClose}>
          Close
        </Button>
        {result.added.length > 0 && (
          <Link to="/vocabulary/review" className={buttonClasses()}>
            Start reviewing
          </Link>
        )}
      </div>
    </div>
  )
}
