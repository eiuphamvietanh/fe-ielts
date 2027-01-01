import { useQueryClient } from '@tanstack/react-query'
import { errorMessage, isStatus } from '../../shared/api/client'

/** Refreshes the admin lists and what this person sees as a student. */
export function useRefreshAdminVocabulary() {
  const client = useQueryClient()
  return () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ['admin-vocabulary'] }),
      client.invalidateQueries({ queryKey: ['vocabulary'] }),
    ])
}

/** The API does not say who may change things, so people who can only view find out here. */
export const changeError = (error: unknown) =>
  isStatus(error, 403) ? 'Your account can view this, but cannot change it.' : errorMessage(error)
