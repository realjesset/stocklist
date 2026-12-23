import { Button } from "@/components/ui/button";

/** In place of the categories or the stocks when there is nothing to pick from. */
export const CatalogueFailed = ({ onRetry }: { onRetry: () => void }) => (
  <div role="alert" className="flex flex-col items-start gap-4 py-8">
    <p className="font-heading text-xl">The stocks did not load.</p>
    <p className="max-w-prose text-pretty text-muted-foreground">
      Whatever you picked before is still saved.
    </p>
    <Button variant="outline" onClick={onRetry}>
      Try again
    </Button>
  </div>
);

/** In place of the introduction when only the prices are missing: picking goes on without. */
export const PricesFailed = ({ onRetry }: { onRetry: () => void }) => (
  <output>
    The latest prices did not load. You can pick without them, or{" "}
    <button
      type="button"
      onClick={onRetry}
      className="rounded-sm text-foreground underline underline-offset-4 outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
    >
      try again
    </button>
    .
  </output>
);
