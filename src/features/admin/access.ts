import { useQuery } from '@tanstack/react-query'
import { canViewAdmin } from '../../shared/api/endpoints'
import { useMe } from '../auth/session'

export function useAdminAccess() {
  const user = useMe().data
  return useQuery({
    queryKey: ['admin-access', user?.id],
    queryFn: canViewAdmin,
    enabled: !!user,
    staleTime: 60_000,
  })
}
