import { ArrowRight01Icon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { createFileRoute } from '@tanstack/react-router'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { tq } from '@/lib/api'

export const Route = createFileRoute('/')({
  // Starts the request while the route loads; the hook below reads the same cache entry.
  loader: ({ context }) => {
    void context.queryClient.prefetchQuery(context.helpers.api.health.get.queryOptions())
  },
  component: Home,
})

function Home() {
  const health = tq.api.health.get.useQuery()
  const apiStatus = health.isPending ? 'checking' : health.isError ? 'unreachable' : health.data.status

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4">
      <h1 className="font-heading text-2xl font-semibold">Stocklist</h1>
      <Badge variant={health.isError ? 'destructive' : 'secondary'}>API {apiStatus}</Badge>
      <Button>
        Get started
        <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} data-icon="inline-end" />
      </Button>
    </main>
  )
}
