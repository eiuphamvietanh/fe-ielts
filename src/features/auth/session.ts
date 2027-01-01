import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { getMe, login, logout } from '../../shared/api/endpoints'
import type { LoginRequest, User } from '../../shared/api/types'

export const ME_KEY = ['me']

/** `data` is null when logged out. */
export const useMe = () => useQuery({ queryKey: ME_KEY, queryFn: getMe, staleTime: Infinity })

export function useLogin() {
  const client = useQueryClient()
  return useMutation({
    mutationFn: (body: LoginRequest) => login(body),
    onSuccess: (user: User) => {
      // Nothing from a previous user may stay on screen.
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== ME_KEY[0] })
      client.setQueryData(ME_KEY, user)
    },
  })
}

export function useLogout() {
  const client = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: logout,
    onSuccess: async () => {
      // Leave the page first, or its login guard would send the user to the login page.
      await navigate('/', { flushSync: true })
      client.setQueryData(ME_KEY, null)
      client.removeQueries({ predicate: (q) => q.queryKey[0] !== ME_KEY[0] })
    },
  })
}

export const loginPath = (next: string) => `/login?next=${encodeURIComponent(next)}`

/** Only paths inside this site are allowed, so a link cannot send users elsewhere after login. */
export function safeNext(next: string | null) {
  return next && /^\/(?![/\\])/.test(next) ? next : '/'
}
