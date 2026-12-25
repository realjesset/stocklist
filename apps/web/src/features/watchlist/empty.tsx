import { Link } from "@tanstack/react-router";
import { cn } from "cn";
import type { RefObject } from "react";

import { buttonVariants } from "@/components/ui/button";
import { SearchButton } from "@/features/search/button";

import { takeBack } from "./swipe/removed";
import { UndoBar } from "./swipe/undo-bar";

/** In place of a page about the watchlist while nothing is on it. */
export const EmptyWatchlist = ({
  headingRef,
}: {
  headingRef?: RefObject<HTMLHeadingElement | null>;
}) => (
  <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
    <h1
      ref={headingRef}
      tabIndex={-1}
      className="font-heading text-3xl leading-tight font-semibold text-balance outline-hidden"
    >
      Nothing on your watchlist yet
    </h1>
    <Link
      to="/getting-started/$step"
      params={{ step: "categories" }}
      className={cn(buttonVariants({ size: "lg" }), "lg:w-full")}
    >
      Pick some stocks
    </Link>
    {/* A small window has the search in `AppNav`. */}
    <div className="w-full max-lg:hidden">
      <SearchButton />
    </div>
    <UndoBar onUndo={takeBack} />
  </main>
);
