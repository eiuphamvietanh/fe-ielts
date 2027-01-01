import { useState } from 'react'
import { Link, useLocation } from 'react-router'
import { History, Menu, Plus, UserRound } from 'lucide-react'
import { useMe } from '../../features/auth/session'
import { cn } from '../../shared/lib/cn'
import { MenuDrawer } from './MenuDrawer'

const iconLink = 'hidden size-11 items-center justify-center rounded-control hover:bg-current/10 sm:flex'

/** Clear over the landing picture, and solid on every other page. */
export function Navbar() {
  const [menuOpen, setMenuOpen] = useState(false)
  const overPicture = useLocation().pathname === '/'
  const user = useMe().data

  return (
    <header
      className={cn(
        'z-20 w-full',
        overPicture
          ? 'absolute top-0 text-white [&_:focus-visible]:outline-white'
          : 'sticky top-0 border-b border-line bg-panel text-ink',
      )}
    >
      <div className={cn('grid grid-cols-[1fr_auto_1fr] items-center px-4 sm:px-8 lg:px-16', overPicture ? 'h-20' : 'h-16')}>
        <Link
          to="/practice/reading"
          className="flex min-h-11 items-center gap-2 justify-self-start rounded-control px-2 text-body-sm font-semibold hover:underline"
        >
          <Plus className="size-4" aria-hidden />
          <span className="max-sm:sr-only">Start practice</span>
        </Link>

        <Link
          to="/"
          aria-label="Shark IELTS, home"
          className="font-display text-body whitespace-nowrap uppercase tracking-[0.2em] sm:text-heading sm:tracking-[0.3em]"
        >
          Shark IELTS
        </Link>

        <div className="flex items-center gap-1 justify-self-end">
          <Link to="/history" aria-label="History" className={iconLink}>
            <History className="size-5" aria-hidden />
          </Link>
          <Link to={user ? '/profile' : '/login'} aria-label={user ? 'Your profile' : 'Log in'} className={iconLink}>
            <UserRound className="size-5" aria-hidden />
          </Link>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-haspopup="dialog"
            className="flex min-h-11 items-center gap-2 rounded-control px-2 text-body-sm font-semibold uppercase hover:bg-current/10"
          >
            <Menu className="size-6" aria-hidden />
            <span className="max-sm:sr-only">Menu</span>
          </button>
        </div>
      </div>
      {menuOpen && <MenuDrawer onClose={() => setMenuOpen(false)} />}
    </header>
  )
}
