import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import type { MyWord, ReviewState } from '../../shared/api/types'
import { getMyWords } from '../../shared/api/vocabulary'
import { useUrlFilters } from '../../shared/lib/useUrlFilters'
import { Button } from '../../shared/ui/Button'
import { buttonClasses } from '../../shared/ui/button-classes'
import { Dialog } from '../../shared/ui/Dialog'
import { SelectField } from '../../shared/ui/Field'
import { Page } from '../../shared/ui/Page'
import { Pagination } from '../../shared/ui/Pagination'
import { SearchBox } from '../../shared/ui/SearchBox'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'
import { STATE_NAMES } from './labels'
import { NoteForm, RemoveWordDialog } from './MyWordForms'
import { NextReview } from './NextReview'
import { useDecks } from './queries'
import { VocabularyNav } from './VocabularyNav'
import { FirstMeaning, StateLabel, WordFacts } from './WordParts'
import { listClasses } from './WordRow'

export function MyWordsPage() {
  const { get, page, set } = useUrlFilters()
  const [editing, setEditing] = useState<MyWord | null>(null)
  const [removing, setRemoving] = useState<MyWord | null>(null)
  const decks = useDecks()
  // Ignore values the API would refuse, such as from an edited link.
  const state = (get('state') in STATE_NAMES ? get('state') : '') as ReviewState | ''
  const deckId = /^\d+$/.test(get('deck')) ? get('deck') : ''
  const search = get('q')
  const filtered = Boolean(state || deckId || search)
  const list = useQuery({
    queryKey: ['vocabulary', 'mine', state, deckId, search, page],
    queryFn: () => getMyWords({ state, deckId, search, page }),
    placeholderData: keepPreviousData,
  })

  return (
    <Page title="My words" actions={<VocabularyNav />}>
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <SearchBox label="Search my words" value={search} onSearch={(text) => text !== search && set('q', text)} />
        <SelectField label="State" value={state} onChange={(e) => set('state', e.target.value)}>
          <option value="">All</option>
          {Object.entries(STATE_NAMES).map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </SelectField>
        <SelectField label="Deck" value={deckId} onChange={(e) => set('deck', e.target.value)}>
          <option value="">All</option>
          {decks.data?.map((deck) => (
            <option key={deck.id} value={deck.id}>
              {deck.name}
            </option>
          ))}
        </SelectField>
      </div>
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState>
          {filtered ? 'Nothing matches these filters.' : 'You have not saved any words yet.'}
          {!filtered && (
            <div className="mt-4">
              <Link to="/vocabulary/search" className={buttonClasses()}>
                Open the dictionary
              </Link>
            </div>
          )}
        </EmptyState>
      ) : (
        <>
          <ul className={listClasses}>
            {list.data.items.map((saved) => {
              // A deck that is no longer published has no name here.
              const deck = decks.data?.find((d) => d.id === saved.deckId)
              return (
                <li key={saved.id} className="flex flex-wrap items-start justify-between gap-4 p-5">
                  <div className="min-w-0 flex-1 basis-72 space-y-2">
                    <h2 className="font-display text-title break-words">
                      <Link to={`/vocabulary/words/${saved.word.id}`} className="underline-offset-4 hover:underline">
                        {saved.word.word}
                      </Link>
                    </h2>
                    <WordFacts word={saved.word} />
                    <FirstMeaning word={saved.word} />
                    {saved.context && (
                      <p className="border-l-2 border-line-strong pl-3 break-words text-muted italic">{saved.context}</p>
                    )}
                    {saved.note && (
                      <p className="break-words whitespace-pre-line">
                        <span className="font-semibold">Note:</span> {saved.note}
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3">
                      <StateLabel state={saved.state} />
                      <NextReview saved={saved} />
                      {deck && <span className="text-body-sm text-muted">From {deck.name}</span>}
                    </div>
                  </div>
                  <div className="flex gap-3">
                    <Button variant="outline" aria-label={`Edit “${saved.word.word}”`} onClick={() => setEditing(saved)}>
                      Edit
                    </Button>
                    <Button variant="outline" aria-label={`Remove “${saved.word.word}”`} onClick={() => setRemoving(saved)}>
                      Remove
                    </Button>
                  </div>
                </li>
              )
            })}
          </ul>
          <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={(next) => set('page', next)} />
        </>
      )}
      {editing && (
        <Dialog title={`Edit “${editing.word.word}”`} onClose={() => setEditing(null)}>
          <NoteForm saved={editing} onDone={() => setEditing(null)} />
          <Button variant="outline" className="mt-3" onClick={() => setEditing(null)}>
            Cancel
          </Button>
        </Dialog>
      )}
      {removing && (
        <RemoveWordDialog
          saved={removing}
          // The last word on a page takes the page with it.
          onRemoved={() => page > 0 && list.data?.items.length === 1 && set('page', page - 1)}
          onClose={() => setRemoving(null)}
        />
      )}
    </Page>
  )
}
