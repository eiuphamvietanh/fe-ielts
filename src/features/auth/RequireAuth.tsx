import { Navigate, Outlet, useLocation } from 'react-router'
import { ErrorState, Loading } from '../../shared/ui/States'
import { loginPath, useMe } from './session'

export function RequireAuth() {
  const me = useMe()
  const location = useLocation()
  if (me.isPending) return <Loading />
  if (me.isError) return <ErrorState error={me.error} onRetry={() => void me.refetch()} />
  if (!me.data) return <Navigate to={loginPath(location.pathname + location.search)} replace />
  return <Outlet />
}
