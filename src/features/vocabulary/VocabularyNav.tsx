import { NavLink } from 'react-router'
import { cn } from '../../shared/lib/cn'

const LINKS = [
  { to: '/vocabulary', label: 'Overview', end: true },
  { to: '/vocabulary/search', label: 'Dictionary' },
  { to: '/vocabulary/mine', label: 'My words' },
]

export function VocabularyNav() {
  return (
    <nav aria-label="Vocabulary" className="flex gap-2">
      {LINKS.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          end={link.end}
          className={({ isActive }) =>
            cn('flex min-h-11 items-center border-b-2 border-transparent px-2 font-semibold', isActive ? 'border-ink' : 'text-muted hover:text-ink')
          }
        >
          {link.label}
        </NavLink>
      ))}
    </nav>
  )
}
