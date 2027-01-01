import { Link } from 'react-router'
import type { DeckSummary, ReviewState } from '../../shared/api/types'
import { cn } from '../../shared/lib/cn'
import { buttonClasses } from '../../shared/ui/button-classes'
import { Page } from '../../shared/ui/Page'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'
import { DeckProgress } from './DeckProgress'
import { STATE_NAMES, words } from './labels'
import { useDecks, useStatistics } from './queries'
import { VocabularyNav } from './VocabularyNav'

const NO_REVIEWS = 'No reviews yet'

export function VocabularyPage() {
  const statistics = useStatistics()
  const decks = useDecks()
  // Both fail together during an exam, so one message is enough.
  const failed = [statistics, decks].find((q) => q.isError)
  return (
    <Page title="Vocabulary" intro="Save words, then review them just before you would forget them." actions={<VocabularyNav />}>
      {failed ? (
        <ErrorState
          error={failed.error}
          onRetry={() => {
            void statistics.refetch()
            void decks.refetch()
          }}
        />
      ) : !statistics.data || !decks.data ? (
        <Loading />
      ) : (
        <div className="space-y-14">
          <DueNow dueNow={statistics.data.dueNow} decks={decks.data} />
          <section aria-labelledby="progress">
            <h2 id="progress" className="font-display text-heading">
              Your progress
            </h2>
            <dl className="mt-5 grid grid-cols-2 gap-px border border-line bg-line lg:grid-cols-4">
              <Figure label="Saved words" value={statistics.data.total} />
              <Figure label="Reviews today" value={statistics.data.reviewsToday} />
              <Figure
                label="Remembered, last 30 days"
                value={statistics.data.successRate === null ? NO_REVIEWS : `${statistics.data.successRate}%`}
              />
              <div className="bg-panel p-5">
                <dt className="text-body-sm text-muted">By state</dt>
                <dd>
                  <ul className="mt-1 text-body-sm">
                    {(Object.keys(STATE_NAMES) as ReviewState[]).map((state) => (
                      <li key={state} className="flex justify-between gap-3">
                        {STATE_NAMES[state]} <strong>{statistics.data.byState[state] ?? 0}</strong>
                      </li>
                    ))}
                  </ul>
                </dd>
              </div>
            </dl>
          </section>
          <section aria-labelledby="decks">
            <h2 id="decks" className="font-display text-heading">
              Decks
            </h2>
            <div className="mt-5">
              {decks.data.length === 0 ? (
                <EmptyState>There are no decks yet.</EmptyState>
              ) : (
                <ul className="grid gap-5 sm:grid-cols-2">
                  {decks.data.map((deck) => (
                    <li key={deck.id} className="flex flex-col gap-3 border border-line bg-panel p-6">
                      <h3 className="font-display text-title break-words">
                        <Link to={`/vocabulary/decks/${deck.id}`} className="underline-offset-4 hover:underline">
                          {deck.name}
                        </Link>
                      </h3>
                      {deck.description && <p className="line-clamp-3 break-words text-muted">{deck.description}</p>}
                      <div className="mt-auto">
                        <DeckProgress deck={deck} />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        </div>
      )}
    </Page>
  )
}

function DueNow({ dueNow, decks }: { dueNow: number; decks: DeckSummary[] }) {
  const next = decks.find((deck) => deck.savedCount < deck.wordCount)
  return (
    <section aria-label="Reviews" className="flex flex-wrap items-center justify-between gap-5 border border-ink bg-panel p-6 sm:p-8">
      {dueNow > 0 ? (
        <>
          <p className="font-display text-heading">{words(dueNow)} to review now</p>
          <Link to="/vocabulary/review" className={buttonClasses({ size: 'lg' })}>
            Review
          </Link>
        </>
      ) : (
        <>
          <div>
            <p className="font-display text-heading">Nothing to review now</p>
            <p className="mt-1 text-muted">
              {next ? 'This is a good time to learn some new words.' : 'Look up a word to add to your list.'}
            </p>
          </div>
          <Link
            to={next ? `/vocabulary/decks/${next.id}` : '/vocabulary/search'}
            className={buttonClasses({ size: 'lg' })}
          >
            {next ? 'Learn new words' : 'Open the dictionary'}
          </Link>
        </>
      )}
    </section>
  )
}

function Figure({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="bg-panel p-5">
      <dt className="text-body-sm text-muted">{label}</dt>
      <dd className={cn('mt-1', value === NO_REVIEWS ? 'font-semibold' : 'font-display text-heading')}>{value}</dd>
    </div>
  )
}
