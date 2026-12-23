import { cn } from "cn";

import { useWatchlist } from "@/lib/watchlist/store";

import type { Step } from "../flow";
import { firstFew } from "../model";
import { categoryGrid, sectionGrid } from "./grid";

const CATEGORIES = 10;

const Blank = ({ className }: { className: string }) => (
  <span className={cn("block rounded-md bg-muted", className)} />
);

const BlankRow = () => (
  <li className="flex min-h-14 items-center gap-3 py-2">
    <Blank className="size-6 shrink-0" />
    <span className="flex flex-1 flex-col gap-2">
      <Blank className="h-4 w-32" />
      <Blank className="h-3 w-44 max-w-full" />
    </span>
  </li>
);

const blanks = (count: number) => Array.from({ length: count }, (_, at) => at);

/** Where the rows will be. It is only seen when they take longer than a moment. */
export const Loading = ({ step }: { step: Step }) => {
  const chosen = useWatchlist().categories.length;

  return (
    <div className="animate-in delay-200 duration-300 fill-mode-backwards fade-in">
      <output className="sr-only">Loading</output>
      {step === "categories" ? (
        <ul aria-hidden="true" className={categoryGrid}>
          {blanks(CATEGORIES).map((at) => (
            <BlankRow key={at} />
          ))}
        </ul>
      ) : (
        <div aria-hidden="true" className={sectionGrid}>
          {blanks(chosen).map((section) => (
            <ul key={section} className="flex flex-col gap-0.5">
              <li className="flex min-h-14 items-center border-b lg:min-h-21">
                <Blank className="h-6 w-28" />
              </li>
              {blanks(firstFew(chosen)).map((at) => (
                <BlankRow key={at} />
              ))}
            </ul>
          ))}
        </div>
      )}
    </div>
  );
};
