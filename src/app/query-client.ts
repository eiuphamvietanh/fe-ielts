import { QueryClient } from '@tanstack/react-query'
import { ME_KEY } from '../features/auth/session'
import { ApiError, onUnauthorized } from '../shared/api/client'

export function createQueryClient() {
  const client = new QueryClient({
    defaultOptions: {
      queries: {
        // Only connection and server problems are worth trying again.
        retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
        refetchOnWindowFocus: false,
      },
    },
  })
  // The login guard sees this and goes to the login page, then back again.
  onUnauthorized(() => client.setQueryData(ME_KEY, null))
  return client
}
