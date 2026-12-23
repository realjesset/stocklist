import { CATEGORIES } from "../data";
import type { Category } from "../data";
import { categoryStocks, previewOf } from "../model";
import { Performance } from "./performance";
import { Pick } from "./pick";

export const nameClass =
  "font-heading text-lg leading-tight font-medium sm:text-xl lg:text-[1.625rem]";

const CategoryRow = ({
  category,
  checked,
  onToggle,
  watched,
}: {
  category: Category;
  checked: boolean;
  onToggle: (id: string) => void;
  /** How many of its stocks are already on the watchlist. */
  watched: number;
}) => {
  const stocks = categoryStocks(category);

  return (
    // Unchosen rows are what the step to the stocks removes.
    <li data-leave={checked ? undefined : ""} className="flex min-w-0">
      <Pick
        checked={checked}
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
            {watched > 0 ? `${watched} on your watchlist` : previewOf(stocks)}
          </span>
        </span>
        <Performance flip={`performance:${category.id}`} stocks={stocks} />
      </Pick>
    </li>
  );
};

/** Step one: every category as a row. */
export const Categories = ({
  chosen,
  onToggle,
  picked,
}: {
  chosen: ReadonlySet<string>;
  onToggle: (id: string) => void;
  picked: readonly string[];
}) => (
  <fieldset className="min-w-0">
    <legend className="sr-only">Categories</legend>
    <ul className="grid grid-cols-1 gap-0.5 sm:grid-cols-2 sm:gap-x-10 lg:min-h-[calc(100svh-8.5rem)] lg:auto-rows-fr lg:grid-cols-1 lg:gap-x-12 xl:grid-cols-2">
      {CATEGORIES.map((category) => (
        <CategoryRow
          key={category.id}
          category={category}
          checked={chosen.has(category.id)}
          onToggle={onToggle}
          watched={
            category.symbols.filter((symbol) => picked.includes(symbol)).length
          }
        />
      ))}
    </ul>
  </fieldset>
);
