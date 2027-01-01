import { Link } from 'react-router'
import { buttonClasses } from '../shared/ui/button-classes'
import { Page } from '../shared/ui/Page'

export function NotFoundPage() {
  return (
    <Page title="Page not found" intro="The link may be old or mistyped.">
      <Link to="/" className={buttonClasses()}>
        Go to the home page
      </Link>
    </Page>
  )
}

/** Shown when a page crashes. */
export function CrashPage() {
  return (
    <Page title="Something went wrong" intro="Reload the page to try again. Answers you already gave are kept.">
      <button type="button" className={buttonClasses()} onClick={() => window.location.reload()}>
        Reload
      </button>
    </Page>
  )
}
