import { memo } from "react";

import type { Category } from "@/lib/api/queries";

import type { Prices } from "../catalogue";
import { previewOf } from "../model";
import { categoryGrid } from "./grid";
import { Performance } from "./performance";
import { Pick } from "./pick";

export const nameClass =
  "font-heading text-lg leading-tight font-medium sm:text-xl lg:text-[1.625rem]";

const PlainCategoryRow = ({
  category,
  checked,
  onToggle,
  prices,
  watched,
}: {
  category: Category;
  checked: boolean;
  onToggle: (id: string) => void;
  prices: Prices;
  /** How many of its stocks are already on the watchlist. */
  watched: number;
}) => {
  const { stocks } = category;
  const inside = stocks ? previewOf(stocks) : "Not available right now";

  return (
    // Unchosen rows are what the step to the stocks removes.
    <li data-leave={checked ? undefined : ""} className="flex min-w-0">
      <Pick
        checked={checked}
        // One that was chosen before can still be dropped.
        disabled={stocks === null && !checked}
        onChange={() => {
          onToggle(category.id);
        }}
        className="min-w-0 flex-1 lg:-mx-4 lg:px-4"
      >
        <span className="min-w-0 flex-1">
          <span
            data-flip={`name:${category.id}`}
            className={`block w-fit ${nameClass}`}
          >
            {category.name}
          </span>
          <span className="mt-0.5 block truncate text-xs text-muted-foreground lg:mt-1 lg:text-sm">
            {watched > 0 ? `${watched} on your watchlist` : inside}
          </span>
        </span>
        {stocks && (
          <Performance
            flip={`performance:${category.id}`}
            prices={prices}
            stocks={stocks}
          />
        )}
      </Pick>
    </li>
  );
};

/** Drawn again only when it is chosen or dropped, or its prices change. */
const CategoryRow = memo(PlainCategoryRow);

/** Step one: every category as a row. */
export const Categories = ({
  categories,
  chosen,
  onToggle,
  picked,
  prices,
}: {
  categories: readonly Category[];
  chosen: ReadonlySet<string>;
  onToggle: (id: string) => void;
  picked: readonly string[];
  prices: Prices;
}) => (
  <fieldset className="min-w-0">
    <legend className="sr-only">Categories</legend>
    <ul className={categoryGrid}>
      {categories.map((category) => (
        <CategoryRow
          key={category.id}
          category={category}
          checked={chosen.has(category.id)}
          onToggle={onToggle}
          prices={prices}
          watched={
            category.stocks?.filter(({ symbol }) => picked.includes(symbol))
              .length ?? 0
          }
        />
      ))}
    </ul>
  </fieldset>
);
