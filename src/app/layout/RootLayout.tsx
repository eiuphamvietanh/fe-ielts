import { Outlet, ScrollRestoration } from 'react-router'
import { Navbar } from '../navbar/Navbar'
import { Footer } from './Footer'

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
      <Footer />
      {/* The first page of a visit always has the key "default", so use its path instead */}
      <ScrollRestoration getKey={(location) => (location.key === 'default' ? location.pathname : location.key)} />
    </div>
  )
}
