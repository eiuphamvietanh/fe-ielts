import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ApiError } from '../../shared/api/client'
import type { DeckStatus } from '../../shared/api/types'
import { createDeck, getAdminDecks } from '../../shared/api/vocabulary-admin'
import { formatDate, STATUS_NAMES } from '../../shared/config/labels'
import { useUrlFilters } from '../../shared/lib/useUrlFilters'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { buttonClasses } from '../../shared/ui/button-classes'
import { Dialog } from '../../shared/ui/Dialog'
import { SelectField } from '../../shared/ui/Field'
import { Page } from '../../shared/ui/Page'
import { Pagination } from '../../shared/ui/Pagination'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'
import { words } from '../vocabulary/labels'
import { listClasses } from '../vocabulary/WordRow'
import { DeckFields } from './DeckFields'
import { changeError, useRefreshAdminVocabulary } from './shared'

const STATUSES: DeckStatus[] = ['DRAFT', 'PUBLISHED']

export function AdminDecksPage() {
  const { get, page, set } = useUrlFilters()
  const [creating, setCreating] = useState(false)
  const status = STATUSES.find((s) => s === get('status')) ?? ''
  const list = useQuery({
    queryKey: ['admin-vocabulary', 'decks', status, page],
    queryFn: () => getAdminDecks({ status, page }),
    placeholderData: keepPreviousData,
  })
  return (
    <Page
      title="Manage decks"
      actions={
        <>
          <Link to="/admin/words" className={buttonClasses({ variant: 'outline' })}>
            Manage words
          </Link>
          <Button onClick={() => setCreating(true)}>New deck</Button>
        </>
      }
    >
      <div className="mb-6 max-w-60">
        <SelectField label="Status" value={status} onChange={(e) => set('status', e.target.value)}>
          <option value="">All</option>
          {STATUSES.map((value) => (
            <option key={value} value={value}>
              {STATUS_NAMES[value]}
            </option>
          ))}
        </SelectField>
      </div>
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState>{status ? 'Nothing matches this filter.' : 'There are no decks yet.'}</EmptyState>
      ) : (
        <>
          <ul className={listClasses}>
            {list.data.items.map((deck) => (
              <li key={deck.id} className="flex flex-wrap items-center justify-between gap-4 p-5">
                <div className="min-w-0">
                  <h2 className="font-display text-title break-words">{deck.name}</h2>
                  <p className="text-body-sm text-muted">
                    <strong>{STATUS_NAMES[deck.status]}</strong> · {words(deck.wordCount)} · changed {formatDate(deck.updatedAt)}
                  </p>
                </div>
                <Link to={`/admin/decks/${deck.id}`} aria-label={`Edit ${deck.name}`} className={buttonClasses({ variant: 'outline' })}>
                  Edit
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={(next) => set('page', next)} />
        </>
      )}
      {creating && <NewDeckDialog onClose={() => setCreating(false)} />}
    </Page>
  )
}

function NewDeckDialog({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const refresh = useRefreshAdminVocabulary()
  const [form, setForm] = useState({ name: '', description: '' })
  const create = useMutation({
    mutationFn: () => createDeck({ name: form.name.trim(), description: form.description.trim() || null }),
    onSuccess: (deck) => {
      void refresh()
      void navigate(`/admin/decks/${deck.id}`)
    },
  })
  return (
    <Dialog title="New deck" onClose={onClose}>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault()
          create.mutate()
        }}
      >
        <p>It starts as a draft, hidden from students until you publish it.</p>
        {create.error && <Alert>{changeError(create.error)}</Alert>}
        <DeckFields value={form} onChange={setForm} errors={create.error instanceof ApiError ? create.error.fieldErrors : {}} />
        <div className="flex justify-end gap-3">
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={create.isPending}>
            Create deck
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
