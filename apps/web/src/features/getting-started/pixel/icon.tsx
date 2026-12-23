import { cn } from "cn";

import { AIR_FUNDS_ART } from "./art-air-funds";
import { BRANDS_PLAY_ART } from "./art-brands-play";
import { CATEGORY_ART } from "./art-categories";
import { HEALTH_MONEY_ART } from "./art-health-money";
import { TECH_ART } from "./art-tech";

const ART: Record<string, string> = {
  ...TECH_ART,
  ...HEALTH_MONEY_ART,
  ...BRANDS_PLAY_ART,
  ...AIR_FUNDS_ART,
};

interface Drawing {
  path: string;
  viewBox: string;
}

/** One path with a unit square for every run of filled pixels in a row. */
const draw = (art: string): Drawing => {
  const rows = art.trim().split("\n");
  return {
    path: rows
      .flatMap((row, y) =>
        [...row.matchAll(/#+/gu)].map(
          ({ 0: run, index }) =>
            `M${index} ${y}h${run.length}v1h-${run.length}z`
        )
      )
      .join(""),
    viewBox: `0 0 ${rows[0]?.length ?? 0} ${rows.length}`,
  };
};

const drawn = new Map<string, Drawing>();

const drawingOf = (art: string) => {
  const known = drawn.get(art);
  if (known) {
    return known;
  }
  const drawing = draw(art);
  drawn.set(art, drawing);
  return drawing;
};

const Icon = ({ art, className }: { art?: string; className?: string }) => {
  if (art === undefined) {
    return null;
  }
  const { path, viewBox } = drawingOf(art);
  return (
    <svg
      aria-hidden="true"
      viewBox={viewBox}
      fill="currentColor"
      shapeRendering="crispEdges"
      className={cn("aspect-square shrink-0", className)}
    >
      <path d={path} />
    </svg>
  );
};

export const CategoryIcon = ({
  className,
  id,
}: {
  className?: string;
  id: string;
}) => <Icon art={CATEGORY_ART[id]} className={className} />;

export const StockIcon = ({
  className,
  symbol,
}: {
  className?: string;
  symbol: string;
}) => {
  const art = ART[symbol];
  return art === undefined ? (
    // Not drawn yet: the lists change, and a new stock can come in at any time.
    <span
      aria-hidden="true"
      className={cn(
        "grid aspect-square shrink-0 place-items-center border-2 border-current font-heading text-[16cqw] leading-none",
        className
      )}
    >
      {symbol.at(0)}
    </span>
  ) : (
    <Icon art={art} className={className} />
  );
};
