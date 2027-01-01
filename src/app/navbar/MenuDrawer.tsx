import { useEffect, useRef } from 'react'
import { Link, NavLink } from 'react-router'
import { X } from 'lucide-react'
import { useAdminAccess } from '../../features/admin/access'
import { useLogout, useMe } from '../../features/auth/session'
import { errorMessage } from '../../shared/api/client'
import { SKILLS } from '../../shared/config/skills'
import { cn } from '../../shared/lib/cn'
import { Alert } from '../../shared/ui/Alert'
import { Button } from '../../shared/ui/Button'
import { buttonClasses } from '../../shared/ui/button-classes'

/** Slides in from the right. A modal <dialog>, so the browser traps focus and handles Escape. */
export function MenuDrawer({ onClose }: { onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  const user = useMe().data
  const logout = useLogout()
  const managesTests = useAdminAccess('tests').data === true
  const managesVocabulary = useAdminAccess('vocabulary').data === true

  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
    return () => dialog?.close()
  }, [])

  const links = [
    ...SKILLS.map((item) => ({ to: `/practice/${item.path}`, label: item.name })),
    { to: '/vocabulary', label: 'Vocabulary' },
    ...(user
      ? [
          { to: '/history', label: 'History' },
          { to: '/profile', label: 'Profile' },
        ]
      : []),
    ...(user && managesTests ? [{ to: '/admin/tests', label: 'Manage tests' }] : []),
    ...(user && managesVocabulary
      ? [
          { to: '/admin/words', label: 'Manage words' },
          { to: '/admin/decks', label: 'Manage decks' },
        ]
      : []),
  ]

  return (
    <dialog
      ref={ref}
      aria-label="Menu"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === ref.current) onClose() // the backdrop
      }}
      className="ml-auto h-dvh max-h-none w-full max-w-none bg-panel text-ink shadow-overlay backdrop:bg-ink/50 motion-safe:animate-drawer-in sm:w-96 [&_:focus-visible]:outline-ink"
    >
      <div className="flex h-full flex-col">
        <div className="flex h-20 items-center justify-end px-6">
          <button
            type="button"
            onClick={onClose}
            className="flex min-h-11 items-center gap-2 rounded-control px-2 text-body-sm font-semibold hover:bg-surface"
          >
            Close
            <X className="size-6" aria-hidden />
          </button>
        </div>

        <nav aria-label="Main" className="flex-1 overflow-y-auto px-8">
          <ul className="space-y-2">
            {links.map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    cn('block py-2 font-display text-heading hover:underline', isActive && 'underline')
                  }
                >
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <div className="space-y-3 border-t border-line p-8">
          {logout.error && <Alert>{errorMessage(logout.error)}</Alert>}
          {user ? (
            <>
              <p className="text-body-sm text-muted">Logged in as {user.username}</p>
              <Button
                variant="outline"
                className="w-full"
                loading={logout.isPending}
                onClick={() => logout.mutate(undefined, { onSuccess: onClose })}
              >
                Log out
              </Button>
            </>
          ) : (
            <>
              <Link to="/login" onClick={onClose} className={buttonClasses({ className: 'w-full' })}>
                Log in
              </Link>
              <Link
                to="/register"
                onClick={onClose}
                className={buttonClasses({ variant: 'outline', className: 'w-full' })}
              >
                Create an account
              </Link>
            </>
          )}
        </div>
      </div>
    </dialog>
  )
}
