import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useId } from "react";

import { Button } from "@/components/ui/button";
import type { Category } from "@/lib/api/queries";

import type { FlowProps } from "../flow";
import { lookOf, vars } from "./looks";

/** Picks that Next shows a dot for. */
const COLLECTED = 5;

/** A dot for every category, that turns the wheel to it. */
export const Dock = ({
  categories,
  chosen,
  front,
  onGo,
}: {
  categories: readonly Category[];
  chosen: ReadonlySet<string>;
  front: number;
  onGo: (index: number) => void;
}) => (
  <nav aria-label="All categories" className="relative [grid-area:dock]">
    <ul className="flex justify-center px-2">
      {categories.map(({ id, name }, index) => (
        <li key={id} className="w-8 min-w-0 shrink">
          <button
            type="button"
            aria-current={index === front ? "true" : undefined}
            onClick={() => {
              onGo(index);
            }}
            className="grid h-11 w-full place-items-center rounded-full outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span
              data-on={chosen.has(id) ? "" : undefined}
              className="orbit-dot"
            />
            <span className="sr-only">
              {name}
              {chosen.has(id) && ", picked"}
            </span>
          </button>
        </li>
      ))}
    </ul>
  </nav>
);

/** The way on, with a dot in the colour of each pick where there is room for them. */
export const Next = ({
  flow: { chosen, onNext, sections },
}: {
  flow: FlowProps;
}) => {
  const statusId = useId();
  const names = sections.map(({ category }) => category.name);

  return (
    <div className="orbit-bar @container relative flex items-center px-4 pt-1 pb-4 [grid-area:bar] lg:justify-end lg:pr-10 lg:pb-5">
      <output id={statusId} className="sr-only">
        {names.length === 0
          ? "Nothing picked."
          : `${names.length} picked: ${names.join(", ")}`}
      </output>
      <Button
        size="lg"
        aria-disabled={chosen.size === 0}
        aria-describedby={statusId}
        onClick={onNext}
        className="h-13 rounded-full bg-(--orbit-ink) px-6 text-(--orbit-page) hover:bg-(--orbit-ink) aria-disabled:cursor-not-allowed aria-disabled:opacity-50 max-lg:mr-27 max-lg:flex-1 lg:mr-24 lg:min-w-44"
      >
        {chosen.size > 0 && (
          <span aria-hidden="true" className="flex -space-x-1.5">
            {sections.slice(-COLLECTED).map(({ category: { id } }) => (
              <span
                key={id}
                style={{ backgroundColor: lookOf(id, "light").page }}
                className="orbit-collected size-5 rounded-full border-2 border-(--orbit-page)"
              />
            ))}
          </span>
        )}
        Next
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          strokeWidth={2.5}
          data-icon="inline-end"
        />
      </Button>
    </div>
  );
};

export const Arrow = ({
  onMove,
  way,
}: {
  onMove: (way: -1 | 1) => void;
  way: -1 | 1;
}) => (
  <button
    type="button"
    aria-label={way === 1 ? "Next category" : "Previous category"}
    onClick={() => {
      onMove(way);
    }}
    style={vars({ "--way": way })}
    className="orbit-arrow grid size-14 shrink-0 place-items-center rounded-full outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    <HugeiconsIcon
      icon={way === 1 ? ArrowRight01Icon : ArrowLeft01Icon}
      strokeWidth={2.5}
      className="size-6"
    />
  </button>
);
