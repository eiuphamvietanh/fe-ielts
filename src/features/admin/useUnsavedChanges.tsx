import { useEffect, useRef } from 'react'
import { useBlocker, useNavigate } from 'react-router'
import { ConfirmDialog } from '../../shared/ui/ConfirmDialog'

/** Asks before leaving with unsaved changes. Use `go` to move on after a save, without the question. */
export function useUnsavedChanges(dirty: boolean) {
  const navigate = useNavigate()
  const leaving = useRef(false)
  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      dirty && !leaving.current && currentLocation.pathname !== nextLocation.pathname,
  )
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  async function go(path: string, replace = false) {
    leaving.current = true
    await navigate(path, { replace })
    leaving.current = false
  }

  const dialog = blocker.state === 'blocked' && (
    <ConfirmDialog
      title="Leave without saving?"
      confirmLabel="Leave"
      cancelLabel="Stay"
      danger
      onConfirm={() => blocker.proceed()}
      onClose={() => blocker.reset()}
    >
      <p>Your changes are not saved.</p>
    </ConfirmDialog>
  )
  return { go, dialog }
}
