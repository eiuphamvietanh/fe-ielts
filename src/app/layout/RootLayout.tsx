import { Outlet, ScrollRestoration } from 'react-router'
import { Navbar } from '../navbar/Navbar'

export function RootLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-30 focus:bg-panel focus:px-4 focus:py-2 focus:text-ink focus:shadow-overlay"
      >
        Skip to main content
      </a>
      <Navbar />
      <main id="main" className="flex-1">
        <Outlet />
      </main>
      <footer className="border-t border-line bg-panel px-6 py-8 text-center text-body-sm text-muted">
        Shark IELTS. Independent practice material, not connected to the official IELTS partners.
      </footer>
      <ScrollRestoration />
    </div>
  )
}
