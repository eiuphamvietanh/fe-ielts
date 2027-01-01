import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { useLayoutEffect, useRef, useState } from 'react'
import { ArrowDown, ArrowUp, Check, Trash2 } from 'lucide-react'
import { isStatus } from '../../shared/api/client'
import type { Word } from '../../shared/api/types'
import { addDeckWords, getAdminWords, removeDeckWord, reorderDeckWords } from '../../shared/api/vocabulary-admin'
import { cn } from '../../shared/lib/cn'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { controlClasses } from '../../shared/ui/control-classes'
import { SearchBox } from '../../shared/ui/SearchBox'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'
import { moveTo } from '../admin/lists'
import { WordFacts } from '../vocabulary/WordParts'
import { listClasses } from '../vocabulary/WordRow'
import { changeError, useRefreshAdminVocabulary } from './shared'

type Props = {
  deckId: number
  words: Word[]
  /** Word ids in an order that is not saved yet. */
  order: number[] | null
  onOrder: (order: number[] | null) => void
}

export function DeckWords({ deckId, words, order, onOrder }: Props) {
  const refresh = useRefreshAdminVocabulary()
  const [moved, setMoved] = useState('')
  const list = useRef<HTMLOListElement>(null)
  const focusNext = useRef<string | null>(null)
  const byId = new Map(words.map((word) => [word.id, word]))
  const shown = order ? order.flatMap((id) => byId.get(id) ?? []) : words
  const locked = order !== null

  const change = useMutation({
    mutationFn: async (next: { add: number } | { remove: number } | { order: number[] }) => {
      if ('add' in next) await addDeckWords(deckId, [next.add])
      else if ('remove' in next) await removeDeckWord(deckId, next.remove)
      else await reorderDeckWords(deckId, next.order)
      await refresh()
    },
    onSuccess: (_, next) => 'order' in next && onOrder(null),
    onError: (error, next) => {
      // 400: the deck has other words now, so this order can never be saved.
      if ('order' in next && isStatus(error, 400)) onOrder(null)
      void refresh()
    },
  })
  const outdated = change.variables && 'order' in change.variables && isStatus(change.error, 400)

  function move(from: number, to: number, control: string | null) {
    const target = Math.max(0, Math.min(to, shown.length - 1))
    if (target === from) return
    onOrder(moveTo(shown, from, target).map((word) => word.id))
    setMoved(`${shown[from].word} is now number ${target + 1}`)
    focusNext.current = control && `${control}-${shown[from].id}`
  }

  // Moving a row takes the focus away, so give it back.
  useLayoutEffect(() => {
    const id = focusNext.current?.split('-')[1]
    const wanted = list.current?.querySelector<HTMLElement>(`[data-control="${focusNext.current}"]:not(:disabled)`)
    const other = list.current?.querySelector<HTMLElement>(`[data-control$="-${id}"]:not(:disabled)`)
    if (focusNext.current) (wanted ?? other)?.focus()
    focusNext.current = null
  })

  return (
    <div className="grid items-start gap-8 lg:grid-cols-[2fr_1fr]">
      <div className="min-w-0 space-y-4">
        {change.error && (
          <Alert>
            {outdated
              ? 'Someone else changed this deck, so the new order was not saved. This is the current list.'
              : changeError(change.error)}
          </Alert>
        )}
        {shown.length === 0 ? (
          <EmptyState>This deck has no words yet. It needs at least one before you can publish it.</EmptyState>
        ) : (
          <ol ref={list} className={listClasses}>
            {shown.map((word, i) => (
              <li key={word.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0 flex-1 basis-40">
                  <p className="font-semibold break-words">{word.word}</p>
                  <WordFacts word={word} />
                </div>
                <div className="flex items-center gap-2">
                  <input
                    key={i}
                    type="number"
                    min={1}
                    max={shown.length}
                    defaultValue={i + 1}
                    data-control={`position-${word.id}`}
                    aria-label={`Position of “${word.word}”`}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && e.currentTarget.value) move(i, Math.trunc(Number(e.currentTarget.value)) - 1, 'position')
                    }}
                    onBlur={(e) => {
                      if (e.target.value && Number(e.target.value) !== i + 1) move(i, Math.trunc(Number(e.target.value)) - 1, null)
                    }}
                    className={cn(controlClasses, 'w-20')}
                  />
                  <Button
                    variant="outline"
                    className="size-11 px-0"
                    disabled={i === 0}
                    data-control={`up-${word.id}`}
                    aria-label={`Move “${word.word}” up`}
                    onClick={() => move(i, i - 1, 'up')}
                  >
                    <ArrowUp className="size-4" aria-hidden />
                  </Button>
                  <Button
                    variant="outline"
                    className="size-11 px-0"
                    disabled={i === shown.length - 1}
                    data-control={`down-${word.id}`}
                    aria-label={`Move “${word.word}” down`}
                    onClick={() => move(i, i + 1, 'down')}
                  >
                    <ArrowDown className="size-4" aria-hidden />
                  </Button>
                  <Button
                    variant="outline"
                    className="size-11 px-0"
                    disabled={locked || change.isPending}
                    aria-label={`Remove “${word.word}” from the deck`}
                    onClick={() => change.mutate({ remove: word.id })}
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </Button>
                </div>
              </li>
            ))}
          </ol>
        )}
        <p role="status" className="sr-only">
          {moved}
        </p>
        {order && (
          <div className="sticky bottom-0 flex flex-wrap items-center justify-end gap-3 border-t border-line bg-surface py-4">
            <p className="text-body-sm">The new order is not saved.</p>
            <Button variant="outline" disabled={change.isPending} onClick={() => onOrder(null)}>
              Undo
            </Button>
            <Button loading={change.isPending} onClick={() => change.mutate({ order })}>
              Save order
            </Button>
          </div>
        )}
      </div>
      <AddWords
        inDeck={byId}
        disabled={locked || change.isPending}
        note={locked ? 'Save or undo the new order first.' : 'New words go to the end.'}
        onAdd={(id) => change.mutate({ add: id })}
      />
    </div>
  )
}

type AddProps = { inDeck: Map<number, Word>; disabled: boolean; note: string; onAdd: (wordId: number) => void }

function AddWords({ inDeck, disabled, note, onAdd }: AddProps) {
  const [search, setSearch] = useState('')
  const found = useQuery({
    queryKey: ['admin-vocabulary', 'words', search, 0],
    queryFn: () => getAdminWords({ search, page: 0 }),
    enabled: search !== '',
    placeholderData: keepPreviousData,
  })
  return (
    <section aria-label="Add words" className="space-y-4 border border-line bg-panel p-5">
      <h3 className="font-semibold">Add words</h3>
      <SearchBox label="Search the dictionary" hint={note} value="" onSearch={setSearch} />
      {search !== '' &&
        (found.isError ? (
          <ErrorState error={found.error} onRetry={() => void found.refetch()} />
        ) : !found.data ? (
          <Loading />
        ) : found.data.items.length === 0 ? (
          <p role="status">No word starts with “{search}”.</p>
        ) : (
          <ul className="max-h-96 divide-y divide-line overflow-y-auto">
            {found.data.items.map((word) => (
              <li key={word.id} className="flex items-center justify-between gap-3 py-3">
                <div className="min-w-0">
                  <p className="font-semibold break-words">{word.word}</p>
                  <WordFacts word={word} />
                </div>
                {inDeck.has(word.id) ? (
                  <span className="inline-flex shrink-0 items-center gap-1 text-body-sm font-semibold">
                    <Check className="size-4" aria-hidden /> In the deck
                  </span>
                ) : (
                  <Button size="sm" disabled={disabled} aria-label={`Add “${word.word}”`} onClick={() => onAdd(word.id)}>
                    Add
                  </Button>
                )}
              </li>
            ))}
          </ul>
        ))}
    </section>
  )
}
