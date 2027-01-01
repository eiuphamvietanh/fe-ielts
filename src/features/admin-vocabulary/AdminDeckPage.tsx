import { useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useParams } from 'react-router'
import { ApiError } from '../../shared/api/client'
import type { AdminDeck, Word } from '../../shared/api/types'
import { allPages } from '../../shared/api/vocabulary'
import {
  deleteDeck,
  getAdminDeck,
  getAdminDeckWords,
  publishDeck,
  unpublishDeck,
  updateDeck,
} from '../../shared/api/vocabulary-admin'
import { STATUS_NAMES } from '../../shared/config/labels'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { buttonClasses } from '../../shared/ui/button-classes'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'
import { Page } from '../../shared/ui/Page'
import { ErrorState, Loading } from '../../shared/ui/States'
import { useUnsavedChanges } from '../admin/useUnsavedChanges'
import { DeckFields } from './DeckFields'
import { DeckWords } from './DeckWords'
import { changeError, useRefreshAdminVocabulary } from './shared'

export function AdminDeckPage() {
  const id = Number(useParams().id)
  const deck = useQuery({ queryKey: ['admin-vocabulary', 'deck', id], queryFn: () => getAdminDeck(id) })
  // The new order has to name every word, so all pages are needed.
  const words = useQuery({
    queryKey: ['admin-vocabulary', 'deck-words', id],
    queryFn: () => allPages((params) => getAdminDeckWords(id, params)),
  })
  const failed = [deck, words].find((q) => q.isError && !q.data)
  if (failed) {
    return (
      <ErrorState
        error={failed.error}
        onRetry={() => {
          void deck.refetch()
          void words.refetch()
        }}
      />
    )
  }
  if (!deck.data || !words.data) return <Loading />
  return <DeckEditor key={id} deck={deck.data} words={words.data} />
}

type Action = 'publish' | 'unpublish' | 'delete'

function DeckEditor({ deck, words }: { deck: AdminDeck; words: Word[] }) {
  const refresh = useRefreshAdminVocabulary()
  const [form, setForm] = useState({ name: deck.name, description: deck.description ?? '' })
  const [saved, setSaved] = useState(form)
  const [order, setOrder] = useState<number[] | null>(null)
  const [action, setAction] = useState<Action | null>(null)
  const dirty = form.name !== saved.name || form.description !== saved.description
  const { go, dialog } = useUnsavedChanges(dirty || order !== null)

  const save = useMutation({
    mutationFn: () => updateDeck(deck.id, { name: form.name.trim(), description: form.description.trim() || null }),
    onSuccess: () => {
      setSaved(form)
      return refresh()
    },
  })
  const act = useMutation({
    mutationFn: async (chosen: Action) => {
      if (chosen === 'delete') await deleteDeck(deck.id)
      else await (chosen === 'publish' ? publishDeck : unpublishDeck)(deck.id)
    },
    onSuccess: async (_, chosen) => {
      if (chosen === 'delete') await go('/admin/decks', true)
      setAction(null)
      void refresh()
    },
    // It may have been changed by someone else, so show the real status behind the message.
    onError: () => void refresh(),
  })
  const open = (next: Action) => {
    act.reset()
    setAction(next)
  }
  const confirm = action && {
    title: { publish: 'Publish this deck?', unpublish: 'Unpublish this deck?', delete: 'Delete this deck?' }[action],
    confirmLabel: { publish: 'Publish', unpublish: 'Unpublish', delete: 'Delete deck' }[action],
    text: {
      publish: 'Students will see it at once and can learn its words. You can still change or unpublish it later.',
      unpublish: 'Students no longer see it. Words they already learned from it stay in their vocabulary.',
      delete: 'The deck is deleted, but its words stay in the dictionary and in the vocabulary of students. This cannot be undone.',
    }[action],
  }

  return (
    <Page
      title={deck.name}
      intro={`${STATUS_NAMES[deck.status]} · ${deck.status === 'DRAFT' ? 'hidden from students' : 'students can see it'}`}
      actions={
        <>
          <Button variant="outline" onClick={() => open('delete')}>
            Delete
          </Button>
          {deck.status === 'DRAFT' ? (
            <Button onClick={() => open('publish')}>Publish</Button>
          ) : (
            <Button variant="outline" onClick={() => open('unpublish')}>
              Unpublish
            </Button>
          )}
        </>
      }
    >
      <Link to="/admin/decks" className="text-body-sm underline">
        All decks
      </Link>
      <form
        className="mt-6 max-w-3xl space-y-5"
        onSubmit={(e) => {
          e.preventDefault()
          save.mutate()
        }}
      >
        {save.error && <Alert>Not saved. {changeError(save.error)}</Alert>}
        <DeckFields value={form} onChange={setForm} errors={save.error instanceof ApiError ? save.error.fieldErrors : {}} />
        <div className="flex items-center gap-4">
          <Button type="submit" loading={save.isPending}>
            Save details
          </Button>
          <p role="status" className="text-body-sm">
            {dirty ? 'Unsaved changes' : save.isSuccess ? 'Saved' : ''}
          </p>
        </div>
      </form>
      <section aria-labelledby="deck-words" className="mt-12">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
          <h2 id="deck-words" className="font-display text-heading">
            Words ({words.length})
          </h2>
          <Link to={`/admin/words/import?deck=${deck.id}`} className={buttonClasses({ variant: 'outline' })}>
            Import words into this deck
          </Link>
        </div>
        <DeckWords deckId={deck.id} words={words} order={order} onOrder={setOrder} />
      </section>
      {confirm && (
        <ConfirmDialog
          title={confirm.title}
          confirmLabel={confirm.confirmLabel}
          danger={action === 'delete'}
          busy={act.isPending}
          error={act.error && changeError(act.error)}
          onConfirm={() => act.mutate(action!)}
          onClose={() => setAction(null)}
        >
          <p>{confirm.text}</p>
        </ConfirmDialog>
      )}
      {dialog}
    </Page>
  )
}
