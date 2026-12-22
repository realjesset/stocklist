import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { noop } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { helpers, tq } from "@/lib/api";

const Home = () => {
  const health = tq.api.health.get.useQuery();
  let apiStatus = "checking";
  if (health.isError) {
    apiStatus = "unavailable";
  } else if (health.isSuccess) {
    apiStatus = health.data.status;
  }

  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4">
      <h1 className="font-heading text-2xl font-semibold">Stocklist</h1>
      <Badge variant={health.isError ? "destructive" : "secondary"}>
        API {apiStatus}
      </Badge>
      <Button>
        Get started
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          strokeWidth={2}
          data-icon="inline-end"
        />
      </Button>
    </main>
  );
};

export const Route = createFileRoute("/")({
  // Starts the request while the route loads; the hook above reads the same cache entry.
  // Not awaited, so the page renders when the API is down and the hook reports the error.
  // A route that cannot render without its data returns the promise instead.
  loader: ({ context }) => {
    void context.queryClient
      .query(helpers.api.health.get.queryOptions())
      .catch(noop);
  },
  component: Home,
});
