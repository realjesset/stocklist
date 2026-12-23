import "./orbit.css";
import { ArrowLeft01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Button } from "@/components/ui/button";

import { CatalogueFailed } from "../failed";
import type { FlowProps } from "../flow";
import { TICK } from "./looks";

/* What the two steps of the orbit skin share. */

const FLOWER =
  "M12 1.5a3.4 3.4 0 0 1 5.3 2.2 3.4 3.4 0 0 1 3 5 3.4 3.4 0 0 1 0 6.6 3.4 3.4 0 0 1-3 5 3.4 3.4 0 0 1-5.3 2.2 3.4 3.4 0 0 1-5.3-2.2 3.4 3.4 0 0 1-3-5 3.4 3.4 0 0 1 0-6.6 3.4 3.4 0 0 1 3-5A3.4 3.4 0 0 1 12 1.5z";
/** The tick of the tiles' badges, in the box of FLOWER and as large on it as it is on theirs. */
const TICK_CORNERS = TICK.map(
  ([x, y]) => `${(12 + x * 10.5).toFixed(2)},${(12 - y * 10.5).toFixed(2)}`
).join(" ");
/** Baseline character width that sets the 90 s travel speed; extra repeats scale the duration. */
const WIDE_CHARS = 24;
/** Em-width wider than an ultrawide window, so the looping half never shows a gap. */
const WIDE_EM = 16;
const RUN_SECONDS = 90;

const emWidthOf = (text: string) => {
  let width = 0;
  for (const char of text) {
    width += char === " " ? 0.2 : 0.5;
  }
  return width;
};
const quiet = "h-11 px-3 text-base hover:bg-muted";

/** A flower with a mark on it, as large as what it is in. */
export const Stamp = ({ mark }: { mark: "cross" | "tick" }) => (
  <>
    <svg viewBox="0 0 24 24" className="absolute inset-0">
      <path d={FLOWER} />
    </svg>
    <svg viewBox="0 0 24 24" className="absolute inset-0">
      {mark === "tick" ? (
        <polygon points={TICK_CORNERS} fill="currentColor" />
      ) : (
        <path d="M8.5 8.5l7 7m0-7l-7 7" stroke="currentColor" strokeWidth={3} />
      )}
    </svg>
  </>
);

/** The tickers in two lines that run past each other. Each is there twice, to have no end. */
export const Tickers = ({ symbols }: { symbols: readonly string[] }) => {
  const list = symbols.filter(Boolean);
  if (list.length === 0) {
    return null;
  }
  const half = Math.ceil(list.length / 2);
  const lines = [
    { id: "top", items: list.slice(0, half) },
    { id: "bottom", items: list.length === 1 ? list : list.slice(half) },
  ];
  return (
    <div className="orbit-tickers absolute inset-0 flex flex-col justify-center overflow-hidden font-heading leading-[0.95] font-extrabold tracking-tight whitespace-pre">
      {lines.map(({ id, items }) => {
        const once = `${items.join("  ")}  `;
        const width = emWidthOf(once) || 1;
        const before = Math.max(2, Math.ceil(WIDE_CHARS / once.length));
        const repeats = Math.max(before, Math.ceil(WIDE_EM / width));
        const text = once.repeat(repeats);
        return (
          <span
            key={id}
            style={{
              animationDuration: `${(RUN_SECONDS * repeats) / before}s`,
            }}
          >
            {text}
            {text}
          </span>
        );
      })}
    </div>
  );
};

/** The way back and past all of it, and the question between them. */
export const Top = ({
  onBack,
  onFinish,
  title,
}: Pick<FlowProps, "onBack" | "onFinish"> & { title: string }) => (
  <>
    <div className="pointer-events-none relative flex items-center justify-between px-2 pt-1 [grid-area:nav] *:pointer-events-auto lg:px-8 lg:pt-4">
      <Button variant="ghost" className={quiet} onClick={onBack}>
        <HugeiconsIcon
          icon={ArrowLeft01Icon}
          strokeWidth={2.5}
          data-icon="inline-start"
        />
        Back
      </Button>
      <Button variant="ghost" className={quiet} onClick={onFinish}>
        Skip
      </Button>
    </div>
    <h1
      tabIndex={-1}
      className="pointer-events-none relative self-center px-4 text-center font-heading text-2xl leading-tight font-bold tracking-tight text-balance outline-hidden [grid-area:title] lg:pt-4 lg:text-3xl lg:[grid-area:nav]"
    >
      {title}
    </h1>
  </>
);

/** A step while there is nothing to pick from: not yet, or because it failed. */
export const Unready = ({
  flow: {
    catalogue: { onRetry, status },
    onBack,
    onFinish,
  },
  title,
}: {
  flow: FlowProps;
  title: string;
}) => (
  <main className="orbit-screen">
    <Top title={title} onBack={onBack} onFinish={onFinish} />
    <div className="grid place-items-center px-6 [grid-area:stage]">
      {status === "failed" ? (
        <CatalogueFailed onRetry={onRetry} />
      ) : (
        <output className="animate-in delay-300 duration-300 fill-mode-backwards fade-in">
          <svg
            viewBox="0 0 24 24"
            aria-hidden="true"
            className="size-32 animate-spin fill-border [animation-duration:3s] motion-reduce:animate-none"
          >
            <path d={FLOWER} />
          </svg>
          <span className="sr-only">Loading</span>
        </output>
      )}
    </div>
  </main>
);
