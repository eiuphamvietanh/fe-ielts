import { QueryClientProvider } from '@tanstack/react-query'
import { createBrowserRouter, RouterProvider } from 'react-router'
import { flush } from './app/flush'
import { createQueryClient } from './app/query-client'
import { routes } from './app/router'

const router = createBrowserRouter(routes)
const queryClient = createQueryClient()

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} flushSync={flush} />
    </QueryClientProvider>
  )
}
