import { Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { CATEGORIES } from "../data";

/**
 * The categories as plain words: a paragraph of them on a phone, an index where
 * there is the height for one (opus.css).
 */
export const Categories = ({
  chosen,
  onToggle,
}: {
  chosen: readonly string[];
  onToggle: (id: string) => void;
}) => (
  <fieldset className="opus-categories -mx-4 min-w-0 bg-background px-4 lg:mx-0 lg:px-0">
    <legend className="sr-only">Categories</legend>
    <div className="opus-words -ml-2 flex flex-wrap gap-x-0.5">
      {CATEGORIES.map(({ id, name }) => (
        <label
          key={id}
          className="opus-word group flex min-h-11 cursor-pointer items-center text-[1.0625rem] select-none dither:text-[0.9375rem]"
        >
          <input
            type="checkbox"
            checked={chosen.includes(id)}
            onChange={() => {
              onToggle(id);
            }}
            className="peer sr-only scroll-my-32"
          />
          <span className="flex h-8 items-center rounded-md px-2 whitespace-nowrap underline decoration-input decoration-1 underline-offset-[0.3em] group-hover:decoration-foreground peer-checked:bg-primary peer-checked:text-primary-foreground peer-checked:no-underline peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring">
            {name}
            {chosen.includes(id) ? (
              <HugeiconsIcon
                icon={Tick02Icon}
                strokeWidth={2.5}
                aria-hidden="true"
                className="opus-tick hidden size-6"
              />
            ) : null}
          </span>
        </label>
      ))}
    </div>
  </fieldset>
);
