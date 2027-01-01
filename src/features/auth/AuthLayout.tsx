import type { ReactNode } from 'react'
import { HeroScene } from '../home/HeroScene'

/** The form on one side and the landing scene on the other. Phones show only the form. */
export function AuthLayout({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-[calc(100dvh-4rem)] bg-panel lg:grid-cols-2">
      <div className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <h1 className="font-display text-display">{title}</h1>
          <div className="mt-8">{children}</div>
        </div>
      </div>
      <div className="relative hidden overflow-hidden lg:block">
        <HeroScene className="absolute inset-0 size-full" />
      </div>
    </div>
  )
}
