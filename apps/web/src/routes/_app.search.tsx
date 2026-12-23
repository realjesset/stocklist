import { createFileRoute } from "@tanstack/react-router";

/** Holds the place of the search page, which is still to be made. */
const SearchPage = () => (
  <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-3 px-6 pb-20 text-center">
    <h1 className="font-heading text-3xl leading-tight font-semibold dither:font-normal">
      Search is on its way
    </h1>
    <p className="text-balance text-muted-foreground">
      Until then, Edit on your watchlist is where you add stocks.
    </p>
  </main>
);

export const Route = createFileRoute("/_app/search")({
  component: SearchPage,
});
