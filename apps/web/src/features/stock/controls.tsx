import {
  ChartCandlestickIcon,
  ChartLineData01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useId, useState } from "react";
import type { ReactNode } from "react";

import { useMediaQuery } from "@/lib/use-media-query";

import { ALL_RANGES, RANGE_NAMES, rangesFor } from "./view";
import type { View } from "./view";

interface Option<Value extends string> {
  content: ReactNode;
  /** Read out in place of the content. */
  name: string;
  value: Value;
}

/**
 * One of a few, side by side. What is pressed is on at once, before what it changes has been
 * drawn: `value` follows a moment later.
 */
const Choice = <Value extends string>({
  className,
  inert,
  legend,
  onChange,
  options,
  value,
}: {
  className?: string;
  inert?: boolean;
  legend: string;
  onChange: (value: Value) => void;
  options: readonly Option<Value>[];
  value: Value;
}) => {
  const group = useId();
  const [pressed, setPressed] = useState<{ before: Value; now: Value }>();
  // Whatever it has become, by the press or by something else, is what counts from here.
  if (pressed && pressed.before !== value) {
    setPressed(undefined);
  }
  const on = pressed?.now ?? value;

  return (
    <fieldset
      inert={inert}
      className={cn(
        "relative flex min-w-0 rounded-xl bg-muted p-0.5",
        className
      )}
    >
      <legend className="sr-only">{legend}</legend>
      {/* One for all of them: it goes from the one that was on to the one that is. */}
      <span
        aria-hidden="true"
        style={{
          translate: `${options.findIndex(({ value: own }) => own === on) * 100}%`,
          width: `calc((100% - 0.25rem) / ${options.length})`,
        }}
        className="absolute inset-y-0.5 left-0.5 rounded-[calc(var(--radius-xl)-2px)] bg-primary transition-[translate] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none forced-colors:bg-[Highlight]"
      />
      {options.map(({ content, name, value: own }) => (
        <label
          key={own}
          className="relative grid h-10 min-w-0 flex-1 cursor-pointer place-items-center rounded-[calc(var(--radius-xl)-2px)] text-sm font-medium text-muted-foreground transition-colors duration-150 select-none hover:text-foreground has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 motion-reduce:transition-none forced-colors:has-checked:text-[HighlightText]"
        >
          <input
            type="radio"
            name={group}
            value={own}
            checked={own === on}
            aria-label={name}
            onChange={() => {
              setPressed({ before: value, now: own });
              onChange(own);
            }}
            className="absolute inset-0 m-0 size-full cursor-pointer opacity-0"
          />
          <span aria-hidden="true">{content}</span>
        </label>
      ))}
    </fieldset>
  );
};

const CHART_OPTIONS = [
  {
    content: (
      <HugeiconsIcon
        icon={ChartLineData01Icon}
        strokeWidth={2}
        className="size-5"
      />
    ),
    name: "Line",
    value: "line",
  },
  {
    content: (
      <HugeiconsIcon
        icon={ChartCandlestickIcon}
        strokeWidth={2}
        className="size-5"
      />
    ),
    name: "Candles",
    value: "candles",
  },
] as const;

export const RangeChoice = ({
  className,
  inert,
  onChange,
  value,
}: {
  className?: string;
  /** Something lies over it. */
  inert?: boolean;
  onChange: (range: View["range"]) => void;
  value: View["range"];
}) => {
  const hasRoom = useMediaQuery(ALL_RANGES);

  return (
    <Choice
      inert={inert}
      legend="How far back"
      options={rangesFor(hasRoom, value).map((range) => ({
        content: range,
        name: RANGE_NAMES[range],
        value: range,
      }))}
      value={value}
      onChange={onChange}
      className={className}
    />
  );
};

export const ChartChoice = ({
  className,
  onChange,
  value,
}: {
  className?: string;
  onChange: (chart: View["chart"]) => void;
  value: View["chart"];
}) => (
  <Choice
    legend="Kind of chart"
    options={CHART_OPTIONS}
    value={value}
    onChange={onChange}
    className={className}
  />
);
