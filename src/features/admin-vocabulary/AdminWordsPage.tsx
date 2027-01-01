import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { getAdminWords } from '../../shared/api/vocabulary-admin'
import { useUrlFilters } from '../../shared/lib/useUrlFilters'
import { buttonClasses } from '../../shared/ui/button-classes'
import { Page } from '../../shared/ui/Page'
import { Pagination } from '../../shared/ui/Pagination'
import { SearchBox } from '../../shared/ui/SearchBox'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'
import { FirstMeaning, WordFacts } from '../vocabulary/WordParts'
import { listClasses } from '../vocabulary/WordRow'

export function AdminWordsPage() {
  const { get, page, set } = useUrlFilters()
  const search = get('q')
  const list = useQuery({
    queryKey: ['admin-vocabulary', 'words', search, page],
    queryFn: () => getAdminWords({ search, page }),
    placeholderData: keepPreviousData,
  })
  return (
    <Page
      title="Manage words"
      actions={
        <>
          <Link to="/admin/decks" className={buttonClasses({ variant: 'outline' })}>
            Manage decks
          </Link>
          <Link to="/admin/words/import" className={buttonClasses({ variant: 'outline' })}>
            Import
          </Link>
          <Link to="/admin/words/new" className={buttonClasses()}>
            New word
          </Link>
        </>
      }
    >
      <div className="mb-6 max-w-lg">
        <SearchBox
          label="Search words"
          hint="Type how the word starts"
          value={search}
          onSearch={(text) => text !== search && set('q', text)}
        />
      </div>
      {list.isPending ? (
        <Loading />
      ) : list.isError ? (
        <ErrorState error={list.error} onRetry={() => void list.refetch()} />
      ) : list.data.items.length === 0 ? (
        <EmptyState>{search ? `No word starts with “${search}”.` : 'The dictionary is empty.'}</EmptyState>
      ) : (
        <>
          <p role="status" className="mb-4 text-body-sm text-muted">
            {list.data.totalItems} found
          </p>
          <ul className={listClasses}>
            {list.data.items.map((word) => (
              <li key={word.id} className="flex items-start justify-between gap-4 p-5">
                <div className="min-w-0 space-y-1">
                  <h2 className="font-display text-title break-words">{word.word}</h2>
                  <WordFacts word={word} />
                  <FirstMeaning word={word} />
                </div>
                <Link
                  to={`/admin/words/${word.id}`}
                  aria-label={`Edit “${word.word}”`}
                  className={buttonClasses({ variant: 'outline' })}
                >
                  Edit
                </Link>
              </li>
            ))}
          </ul>
          <Pagination page={list.data.page} totalPages={list.data.totalPages} onChange={(next) => set('page', next)} />
        </>
      )}
    </Page>
  )
}
