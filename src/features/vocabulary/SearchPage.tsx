import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { isStatus } from '../../shared/api/client'
import { searchWords } from '../../shared/api/vocabulary'
import { useUrlFilters } from '../../shared/lib/useUrlFilters'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { Page } from '../../shared/ui/Page'
import { Pagination } from '../../shared/ui/Pagination'
import { SearchBox } from '../../shared/ui/SearchBox'
import { EmptyState, ErrorState, Loading } from '../../shared/ui/States'
import { VocabularyNav } from './VocabularyNav'
import { listClasses, WordRow } from './WordRow'

export function SearchPage() {
  const { get, page, set } = useUrlFilters()
  const search = get('q')
  // An old answer belongs to an old key, so it can never replace a newer one.
  const found = useQuery({
    queryKey: ['vocabulary', 'search', search, page],
    queryFn: () => searchWords({ search, page }),
    enabled: search !== '',
    placeholderData: keepPreviousData,
    staleTime: 60_000, // typing the same letters again does not use up the limit
  })
  return (
    <Page title="Dictionary" actions={<VocabularyNav />}>
      <div className="mb-8 max-w-xl">
        <SearchBox
          label="Search for a word"
          hint="Type how the word starts"
          value={search}
          onSearch={(text) => text !== search && set('q', text)}
          autoFocus
        />
      </div>
      {search === '' ? (
        <EmptyState>Type a few letters to see words.</EmptyState>
      ) : isStatus(found.error, 429) ? (
        <Alert tone="warning">
          Too many searches. Wait a moment, then try again.{' '}
          <Button variant="outline" size="sm" className="ml-2" onClick={() => void found.refetch()}>
            Try again
          </Button>
        </Alert>
      ) : found.isError ? (
        <ErrorState error={found.error} onRetry={() => void found.refetch()} />
      ) : !found.data ? (
        <Loading label="Searching" />
      ) : (
        <div aria-busy={found.isPlaceholderData}>
          <p role="status" className="mb-4 text-body-sm text-muted">
            {found.data.totalItems === 0 ? `No word starts with “${search}”.` : `${found.data.totalItems} found`}
          </p>
          {found.data.items.length > 0 && (
            <ul className={listClasses}>
              {found.data.items.map((item) => (
                <WordRow key={item.word.id} item={item} />
              ))}
            </ul>
          )}
          <Pagination page={found.data.page} totalPages={found.data.totalPages} onChange={(next) => set('page', next)} />
        </div>
      )}
    </Page>
  )
}
