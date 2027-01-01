import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router'
import { errorMessage, isStatus } from '../../shared/api/client'
import type { MyWord, Rating } from '../../shared/api/types'
import { formatDate } from '../../shared/config/labels'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { buttonClasses } from '../../shared/ui/button-classes'
import { Page } from '../../shared/ui/Page'
import { ErrorState, Loading } from '../../shared/ui/States'
import { RATINGS, words } from './labels'
import { useReviewSession } from './useReviewSession'
import { AudioButton, WordFacts, WordMeanings } from './WordParts'

export function ReviewPage() {
  const { phase, sending, error, ratings, nextDue, rate, load } = useReviewSession()
  return (
    <Page title="Review" className="max-w-3xl" intro={ratings.length > 0 && phase.name === 'cards' && `${words(ratings.length)} reviewed`}>
      {phase.name === 'loading' && <Loading label="Loading your words" />}
      {phase.name === 'failed' &&
        (isStatus(phase.error, 409) ? (
          <div className="space-y-5">
            <Alert tone="warning">{errorMessage(phase.error)}</Alert>
            <Link to="/vocabulary" className={buttonClasses()}>
              Back to vocabulary
            </Link>
          </div>
        ) : (
          <ErrorState error={phase.error} onRetry={() => void load()} />
        ))}
      {phase.name === 'cards' && (
        <Card
          key={`${phase.cards[0].id}-${ratings.length}`}
          card={phase.cards[0]}
          sending={sending}
          error={error}
          onRate={(rating) => void rate(rating)}
        />
      )}
      {phase.name === 'done' && <Summary ratings={ratings} nextDue={nextDue} onCheck={() => void load()} />}
    </Page>
  )
}

type CardProps = { card: MyWord; sending: Rating | null; error: unknown; onRate: (rating: Rating) => void }

function Card({ card, sending, error, onRate }: CardProps) {
  const [open, setOpen] = useState(false)
  const front = useRef<HTMLHeadingElement>(null)
  const back = useRef<HTMLDivElement>(null)
  const { word } = card

  // Moves keyboards and screen readers along with the card.
  useEffect(() => {
    const target = open ? back.current : front.current
    target?.focus({ preventScroll: true })
  }, [open])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
      const at = e.target instanceof Element ? e.target : null
      if (at?.closest('input, textarea, select, [contenteditable="true"], dialog')) return
      if (e.key === ' ' && !open && !at?.closest('a, button')) {
        e.preventDefault() // no scrolling
        setOpen(true)
      }
      const choice = RATINGS[Number(e.key) - 1]
      if (choice && open) onRate(choice.rating)
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  })

  return (
    <div>
      <article className="border border-line bg-panel p-6 sm:p-10">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0 space-y-1">
            <h2 ref={front} tabIndex={-1} className="font-display text-display break-words outline-none!">
              {word.word}
            </h2>
            <WordFacts word={word} />
          </div>
          <AudioButton word={word} />
        </div>
        {card.context && (
          <p className="mt-6 border-l-2 border-line-strong pl-3 break-words text-muted italic">{card.context}</p>
        )}
        {open && (
          <div
            ref={back}
            tabIndex={-1}
            role="region"
            aria-label="Answer"
            className="mt-8 space-y-6 border-t border-line pt-8 outline-none!"
          >
            <WordMeanings meanings={word.meanings} />
            {card.note && (
              <p className="break-words whitespace-pre-line">
                <span className="font-semibold">Your note:</span> {card.note}
              </p>
            )}
          </div>
        )}
      </article>
      <div className="sticky bottom-0 mt-4 space-y-3 bg-surface py-4">
        {error !== null && (
          <Alert>
            {errorMessage(error)} Your answer was not saved. Choose it again.
          </Alert>
        )}
        {open ? (
          <div role="group" aria-label="How well did you remember it?" className="grid grid-cols-4 gap-2 sm:gap-3">
            {RATINGS.map(({ rating, name, hint }, i) => (
              <Button
                key={rating}
                variant="outline"
                disabled={sending !== null}
                aria-busy={sending === rating || undefined}
                aria-keyshortcuts={String(i + 1)}
                onClick={() => onRate(rating)}
                className="min-h-16 flex-col gap-0 px-1"
              >
                {name}
                <span className="text-caption font-normal text-muted">{hint}</span>
              </Button>
            ))}
          </div>
        ) : (
          <Button size="lg" className="w-full" aria-keyshortcuts="Space" onClick={() => setOpen(true)}>
            Show answer
          </Button>
        )}
        <p className="text-center text-body-sm text-muted pointer-coarse:hidden">
          {open ? 'Press 1 to 4 to choose' : 'Press Space to show the answer'}
        </p>
      </div>
    </div>
  )
}

function Summary({ ratings, nextDue, onCheck }: { ratings: Rating[]; nextDue?: string; onCheck: () => void }) {
  return (
    <section aria-label="Summary" className="space-y-6 border border-line bg-panel p-6 sm:p-10">
      <h2 role="status" className="font-display text-heading">
        {ratings.length === 0 ? 'Nothing to review now' : `Well done. ${ratings.length} ${ratings.length === 1 ? 'review' : 'reviews'} finished`}
      </h2>
      {ratings.length > 0 && (
        <dl className="grid grid-cols-4 gap-2 text-center">
          {RATINGS.map(({ rating, name }) => (
            <div key={rating}>
              <dt className="text-body-sm text-muted">{name}</dt>
              <dd className="font-display text-heading">{ratings.filter((r) => r === rating).length}</dd>
            </div>
          ))}
        </dl>
      )}
      {nextDue && <p>You are still learning some of these words. The next one comes back at {formatDate(nextDue)}.</p>}
      <div className="flex flex-wrap gap-3">
        {nextDue && <Button onClick={onCheck}>Check for words</Button>}
        <Link to="/vocabulary" className={buttonClasses({ variant: nextDue ? 'outline' : 'primary' })}>
          {ratings.length === 0 ? 'Find words to learn' : 'Back to vocabulary'}
        </Link>
      </div>
    </section>
  )
}
