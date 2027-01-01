import { useQuery } from '@tanstack/react-query'
import { isStatus } from '../../shared/api/client'
import { getAdminTests } from '../../shared/api/endpoints'
import { getAdminWords } from '../../shared/api/vocabulary-admin'
import { useMe } from '../auth/session'

export type AdminArea = 'tests' | 'vocabulary'

const TRY = { tests: () => getAdminTests({ size: 1 }), vocabulary: () => getAdminWords({ size: 1 }) }

/** The API does not return permissions, so access is found by trying. Each area has its own permission. */
export function useAdminAccess(area: AdminArea) {
  const user = useMe().data
  return useQuery({
    queryKey: ['admin-access', area, user?.id],
    queryFn: async () => {
      try {
        await TRY[area]()
        return true
      } catch (error) {
        if (isStatus(error, 403) || isStatus(error, 401)) return false
        throw error
      }
    },
    enabled: !!user,
    staleTime: 60_000,
  })
}
