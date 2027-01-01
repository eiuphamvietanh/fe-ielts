import { useQuery, useQueryClient } from '@tanstack/react-query'
import { allPages, getDecks, getStatistics } from '../../shared/api/vocabulary'

// Every student query starts with "vocabulary", so one call refreshes lists, counts and statistics together.

export function useRefreshVocabulary() {
  const client = useQueryClient()
  return () => client.invalidateQueries({ queryKey: ['vocabulary'] })
}

export const useStatistics = () =>
  useQuery({ queryKey: ['vocabulary', 'statistics'], queryFn: getStatistics, refetchOnMount: 'always' })

/** All published decks. There is no endpoint for one deck, so its name and description come from here. */
export const useDecks = () => useQuery({ queryKey: ['vocabulary', 'decks'], queryFn: () => allPages(getDecks) })
