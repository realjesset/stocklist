import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider, createRouter } from '@tanstack/react-router'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { api, tq } from '@/lib/api'
import { routeTree } from './routeTree.gen'
import './styles.css'

const queryClient = new QueryClient({
  defaultOptions: {
    // Keeps data a loader just fetched from being fetched again when its component mounts.
    queries: { staleTime: 30_000 },
  },
})

const router = createRouter({
  routeTree,
  context: { queryClient, helpers: tq.createHelpers({ client: api }) },
  defaultPreload: 'intent',
  // TanStack Query owns freshness, so a preload always goes through its cache.
  defaultPreloadStaleTime: 0,
})

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <tq.Provider client={api}>
        <RouterProvider router={router} />
      </tq.Provider>
    </QueryClientProvider>
  </StrictMode>,
)
