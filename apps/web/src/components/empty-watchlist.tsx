import { Link } from "@tanstack/react-router";

import { buttonVariants } from "@/components/ui/button";

/** In place of the page while nothing is on the watchlist. */
export const EmptyWatchlist = () => (
  <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
    <h1 className="font-heading text-3xl leading-tight font-semibold text-balance dither:font-normal">
      Nothing on your watchlist yet
    </h1>
    <Link
      to="/getting-started/$step"
      params={{ step: "categories" }}
      className={buttonVariants({ size: "lg" })}
    >
      Pick some stocks
    </Link>
  </main>
);
