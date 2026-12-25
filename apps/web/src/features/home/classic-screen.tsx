import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";

import { NavDot } from "@/components/nav-dot";
import { ChartDefs } from "@/features/stock/chart";
import { ChartChoice, RangeChoiceOf } from "@/features/stock/controls";
import type { ChartKind } from "@/features/stock/view";
import { StockCard } from "@/features/watchlist/stock-card";

import { ClassicDrawer } from "./classic-drawer";
import { ClassicNews } from "./classic-news";
import { ClassicSearch } from "./classic-search";
import { SAMPLE_RANGES, holdingOf } from "./sample-holding";
import type { SampleRange } from "./sample-holding";
import { LISTED } from "./samples";
import { TABS, useSampleApp } from "./use-sample-app";

/** The app's own watchlist, with stocks that are always the same. */
export const ClassicScreen = ({ onPoke }: { onPoke: () => void }) => {
  const [range, setRange] = useState<SampleRange>("1D");
  const [kind, setKind] = useState<ChartKind>("line");
  const { close, open, openStock, rootRef, setTab, tab } = useSampleApp(onPoke);

  const controls = (
    <div className="flex gap-2">
      <RangeChoiceOf
        ranges={SAMPLE_RANGES}
        value={range}
        onChange={(next) => {
          setRange(next);
          onPoke();
        }}
        className="flex-1"
      />
      <ChartChoice
        value={kind}
        onChange={(next) => {
          setKind(next);
          onPoke();
        }}
        className="w-21 shrink-0"
      />
    </div>
  );

  return (
    <div
      ref={rootRef}
      className="phone-screen relative h-full overflow-clip bg-background"
    >
      <ChartDefs />
      {/* It stays under the other two, and keeps its place in the list. */}
      <div
        data-layer="home"
        inert={open !== undefined || tab !== "home"}
        className="flex h-full flex-col px-4 pt-2"
      >
        {controls}
        <ul
          aria-label="Stocks"
          className="mt-2 no-scrollbar flex min-h-0 flex-1 scroll-pb-24 flex-col gap-2 overflow-y-auto overscroll-contain pb-24"
        >
          {LISTED.map((sample) => (
            <li
              key={sample.symbol}
              data-row={sample.symbol}
              className="shrink-0 rounded-2xl border bg-card"
            >
              <StockCard
                {...holdingOf(sample, range)}
                kind={kind}
                near
                onChoose={openStock}
              />
            </li>
          ))}
        </ul>
      </div>
      {tab !== "home" && (
        <div
          data-layer={tab}
          inert={open !== undefined}
          className="absolute inset-0 bg-background"
        >
          {tab === "search" ? (
            <ClassicSearch onOpen={openStock} range={range} />
          ) : (
            <ClassicNews />
          )}
        </div>
      )}
      <nav
        aria-label="Phone"
        inert={open !== undefined}
        className="absolute bottom-5 left-1/2 z-10 w-56 -translate-x-1/2 rounded-full bg-primary p-1.5 text-primary-foreground shadow-lg"
      >
        <div className="relative grid grid-cols-3">
          {TABS.map(({ icon, id, label }) => (
            <button
              key={id}
              type="button"
              aria-label={label}
              aria-pressed={tab === id}
              onClick={() => {
                setTab(id);
              }}
              className="group grid h-12 place-items-center rounded-full pb-1 outline-hidden focus-visible:ring-3 focus-visible:ring-primary-foreground/70"
            >
              <HugeiconsIcon
                icon={icon}
                strokeWidth={2}
                className="size-6 opacity-65 transition-opacity duration-200 group-hover:opacity-100 group-aria-pressed:opacity-100 motion-reduce:transition-none"
              />
            </button>
          ))}
          <NavDot at={TABS.findIndex(({ id }) => id === tab)} />
        </div>
      </nav>
      {open && (
        <>
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            onClick={close}
            className="phone-dim absolute inset-0 z-20 cursor-default! bg-black/42 dark:bg-black/62"
          />
          <ClassicDrawer
            key={open.symbol}
            controls={controls}
            kind={kind}
            onClose={close}
            range={range}
            sample={open}
          />
        </>
      )}
    </div>
  );
};
