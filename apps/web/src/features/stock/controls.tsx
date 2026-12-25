import {
  ChartCandlestickIcon,
  ChartLineData01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useId } from "react";
import type { ReactNode } from "react";

import type { Range } from "@/lib/api/queries";

import { RANGES, RANGE_NAMES } from "./view";
import type { View } from "./view";

interface Option<Value extends string> {
  className?: string;
  content: ReactNode;
  /** Read out in place of the content. */
  name: string;
  value: Value;
}

/** One of a few, side by side. */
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

  return (
    <fieldset
      inert={inert}
      className={cn("flex min-w-0 rounded-xl bg-muted p-0.5", className)}
    >
      <legend className="sr-only">{legend}</legend>
      {options.map(({ className: ownClass, content, name, value: own }) => (
        <label
          key={own}
          className={cn(
            "relative grid h-10 min-w-0 flex-1 cursor-pointer place-items-center rounded-[calc(var(--radius-xl)-2px)] text-sm font-medium text-muted-foreground transition-colors duration-150 select-none hover:text-foreground has-checked:bg-primary has-checked:text-primary-foreground has-focus-visible:ring-3 has-focus-visible:ring-ring/50 motion-reduce:transition-none",
            ownClass
          )}
        >
          <input
            type="radio"
            name={group}
            value={own}
            checked={own === value}
            aria-label={name}
            onChange={() => {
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

/** Left out on a phone, unless it is the one that is on: a link can lead to it. */
const WIDE_ONLY: ReadonlySet<Range> = new Set<Range>(["3M", "5Y"]);

const RANGE_OPTIONS = RANGES.map((range) => ({
  className: WIDE_ONLY.has(range) ? "max-sm:not-has-checked:hidden" : undefined,
  content: range,
  name: RANGE_NAMES[range],
  value: range,
}));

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
}) => (
  <Choice
    inert={inert}
    legend="How far back"
    options={RANGE_OPTIONS}
    value={value}
    onChange={onChange}
    className={className}
  />
);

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
