import { Link, Outlet } from 'react-router'
import { buttonClasses } from '../../shared/ui/button-classes'
import { Page } from '../../shared/ui/Page'
import { ErrorState, Loading } from '../../shared/ui/States'
import { useAdminAccess } from './access'

export function RequireAdmin() {
  const access = useAdminAccess()
  if (access.isPending) return <Loading />
  if (access.isError) return <ErrorState error={access.error} onRetry={() => void access.refetch()} />
  if (!access.data) {
    return (
      <Page title="No access" intro="Your account cannot manage tests.">
        <Link to="/" className={buttonClasses()}>
          Go to the home page
        </Link>
      </Page>
    )
  }
  return <Outlet />
}
