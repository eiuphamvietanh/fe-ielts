import { Link, Outlet } from 'react-router'
import { buttonClasses } from '../../shared/ui/button-classes'
import { Page } from '../../shared/ui/Page'
import { ErrorState, Loading } from '../../shared/ui/States'
import { useAdminAccess, type AdminArea } from './access'

export function RequireAdmin({ area }: { area: AdminArea }) {
  const access = useAdminAccess(area)
  if (access.isPending) return <Loading />
  if (access.isError) return <ErrorState error={access.error} onRetry={() => void access.refetch()} />
  if (!access.data) {
    return (
      <Page title="No access" intro={`Your account cannot manage ${area}.`}>
        <Link to="/" className={buttonClasses()}>
          Go to the home page
        </Link>
      </Page>
    )
  }
  return <Outlet />
}
