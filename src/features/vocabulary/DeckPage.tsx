import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { getDeckWords } from '../../shared/api/vocabulary'
import { useUrlFilters } from '../../shared/lib/useUrlFilters'
import { Button } from '../../shared/ui/Button'
import { buttonClasses } from '../../shared/ui/button-classes'
import { Linkify } from '../../shared/ui/Linkify'
import { Page } from '../../shared/ui/Page'
import { Pagination } from '../../shared/ui/Pagination'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'
import { DeckProgress } from './DeckProgress'
import { LearnDialog } from './LearnDialog'
import { useDecks } from './queries'
import { listClasses, WordRow } from './WordRow'

export function DeckPage() {
  const id = Number(useParams().id)
  const { page, set } = useUrlFilters()
  const [learning, setLearning] = useState(false)
  const decks = useDecks()
  const deck = decks.data?.find((d) => d.id === id)
  const list = useQuery({
    queryKey: ['vocabulary', 'deck-words', id, page],
    queryFn: () => getDeckWords(id, page),
    placeholderData: keepPreviousData,
    enabled: deck !== undefined,
  })

  if (decks.isPending) return <Loading />
  if (decks.isError) return <ErrorState error={decks.error} onRetry={() => void decks.refetch()} />
  if (!deck) {
    return (
      <Page title="Deck not found" intro="This deck does not exist, or it is no longer published. Words you saved from it are still yours.">
        <Link to="/vocabulary" className={buttonClasses()}>
          See all decks
        </Link>
      </Page>
    )
  }
  return (
    <Page
      title={deck.name}
      intro={
        deck.description && (
          <p className="break-words whitespace-pre-line">
            <Linkify text={deck.description} />
          </p>
        )
      }
      actions={<Button onClick={() => setLearning(true)}>Learn new words</Button>}
    >
      <Link to="/vocabulary" className="text-body-sm underline">
        All decks
      </Link>
      <div className="mt-4 mb-8">
        <DeckProgress deck={deck} />
      </div>
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState>There are no words here.</EmptyState>
      ) : (
        <>
          <ol className={listClasses}>
            {list.data.items.map((item) => (
              <WordRow key={item.word.id} item={item} />
            ))}
          </ol>
          <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={(next) => set('page', next)} />
        </>
      )}
      {learning && <LearnDialog deck={deck} onClose={() => setLearning(false)} />}
    </Page>
  )
}
