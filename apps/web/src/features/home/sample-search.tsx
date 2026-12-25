import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useEffect, useRef, useState } from "react";

import { toMove } from "@/lib/stocks/figures";

import { SampleLogo, dollars } from "./sample-logo";
import { findSamples } from "./samples";
import type { Span } from "./samples";

/** The phone's search: under water, as the app's own. */
export const SampleSearch = ({
  onOpen,
  span,
}: {
  onOpen: (symbol: string) => void;
  span: Span;
}) => {
  const fieldRef = useRef<HTMLInputElement>(null);
  const [query, setQuery] = useState("");
  const found = findSamples(query);

  useEffect(() => {
    fieldRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="flex h-full flex-col px-4 pt-3">
      <label className="home-field flex h-12 shrink-0 items-center gap-2.5 rounded-full px-4">
        <HugeiconsIcon
          icon={Search01Icon}
          strokeWidth={2.5}
          className="size-5 shrink-0"
        />
        <span className="sr-only">Search stocks</span>
        <input
          ref={fieldRef}
          type="search"
          value={query}
          placeholder="Search stocks"
          autoComplete="off"
          spellCheck={false}
          onChange={(event) => {
            setQuery(event.target.value);
          }}
          className="min-w-0 flex-1 bg-transparent font-bold outline-hidden placeholder:font-medium placeholder:text-[#1b1712]/65"
        />
      </label>
      <output className="sr-only">
        {found.length === 1 ? "1 result" : `${found.length} results`}
      </output>
      {found.length === 0 ? (
        <div className="px-4 pt-14 text-center">
          <p className="font-heading text-2xl leading-tight font-extrabold">
            Nothing down here
          </p>
          <p className="mt-2 text-balance">
            Try a company, or something you would regret buying.
          </p>
        </div>
      ) : (
        <ul className="home-scroll mt-2 min-h-0 flex-1 overflow-y-auto pb-24">
          {found.map(({ changes, joke, name, price, symbol }) => {
            const move = toMove(changes[span]);
            return (
              <li key={symbol} data-row={symbol}>
                <button
                  type="button"
                  onClick={() => {
                    onOpen(symbol);
                  }}
                  className="flex w-full items-center gap-3 rounded-2xl px-1 py-2 text-left outline-hidden hover:bg-white/12 focus-visible:bg-white/20 focus-visible:ring-3 focus-visible:ring-[#ffe040] focus-visible:ring-inset"
                >
                  <SampleLogo
                    joke={joke !== undefined}
                    symbol={symbol}
                    className="size-10"
                  />
                  <span className="min-w-0 flex-1 leading-tight">
                    <span className="block font-heading font-extrabold">
                      {symbol}
                    </span>
                    <span className="block truncate text-sm">{name}</span>
                  </span>
                  <span className="text-right leading-tight tabular-nums">
                    <span className="block font-bold">
                      {dollars.format(price)}
                    </span>
                    <span className="block text-sm">{move.text}</span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
