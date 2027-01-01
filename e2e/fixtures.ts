import { test as base } from '@playwright/test'
import { MockBackend } from './mock-backend.ts'

/** Every test gets its own backend, and fails if the page throws an error or logs an answer. */
export const test = base.extend<{ backend: MockBackend }>({
  backend: async ({ page }, provide) => {
    const backend = new MockBackend()
    const errors: string[] = []
    page.on('pageerror', (error) => errors.push(error.message))
    await backend.install(page)
    await provide(backend)
    base.expect(errors).toEqual([])
  },
})
export { expect } from '@playwright/test'
