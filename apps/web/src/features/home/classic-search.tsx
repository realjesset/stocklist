import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";

import { toneOf } from "@/lib/stocks/figures";

import { moveOf } from "./sample-holding";
import type { SampleRange } from "./sample-holding";
import { SampleLogo, dollars } from "./sample-logo";
import type { Sample } from "./samples";
import { useSampleSearch } from "./use-sample-search";

const Found = ({
  onOpen,
  range,
  sample,
}: {
  onOpen: (symbol: string) => void;
  range: SampleRange;
  sample: Sample;
}) => {
  const { joke, name, price, symbol } = sample;
  const move = moveOf(sample, range);

  return (
    <li data-row={symbol}>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          onOpen(symbol);
        }}
        className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left outline-hidden hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset"
      >
        <SampleLogo
          joke={joke !== undefined}
          symbol={symbol}
          className="size-10"
        />
        <span className="min-w-0 flex-1 leading-tight">
          <span className="block font-heading font-semibold">{symbol}</span>
          <span className="block truncate text-sm text-muted-foreground">
            {name}
          </span>
        </span>
        <span className="text-right leading-tight tabular-nums">
          <span className="block font-medium">{dollars.format(price)}</span>
          <span className={cn("block text-sm", toneOf(move))}>{move.text}</span>
        </span>
      </button>
    </li>
  );
};

/** The phone's search. It finds the samples, and a few things that nothing tells of. */
export const ClassicSearch = ({
  onOpen,
  range,
}: {
  onOpen: (symbol: string) => void;
  range: SampleRange;
}) => {
  const { fieldRef, found, query, said, setQuery } = useSampleSearch();

  return (
    <div className="flex h-full flex-col px-4 pt-2">
      <label className="flex h-12 shrink-0 items-center gap-2.5 rounded-xl border border-input bg-card px-3.5 focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50">
        <HugeiconsIcon
          icon={Search01Icon}
          strokeWidth={2}
          className="size-5 shrink-0 text-muted-foreground"
        />
        <span className="sr-only">Search stocks</span>
        <input
          ref={fieldRef}
          type="search"
          value={query}
          placeholder="A company or its symbol"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          className="min-w-0 flex-1 bg-transparent outline-hidden placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:appearance-none"
        />
      </label>
      <output className="sr-only">{said}</output>
      {found.length === 0 ? (
        <p className="px-2 py-6 text-pretty text-muted-foreground">
          No stock called “{query.trim()}”. Try a company, or something you
          would regret buying.
        </p>
      ) : (
        <ul className="mt-2 no-scrollbar min-h-0 flex-1 scroll-pb-24 overflow-y-auto overscroll-contain pb-24">
          {found.map((sample) => (
            <Found
              key={sample.symbol}
              onOpen={onOpen}
              range={range}
              sample={sample}
            />
          ))}
        </ul>
      )}
    </div>
  );
};
