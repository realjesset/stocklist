import { cn } from "cn";

import type { Category } from "@/lib/api/queries";

/**
 * Whom the lists of stocks come from. Their licence asks for this credit. The page it links to
 * names the licence, so this line does not have to.
 */
export const Credits = ({
  categories,
  className,
}: {
  categories: readonly Category[];
  className?: string;
}) => {
  const source = categories.find((category) => category.source)?.source;
  if (!source) {
    return null;
  }

  return (
    <p className={cn("text-xs text-muted-foreground", className)}>
      <span>
        Stock lists by{" "}
        <a
          href={source.url}
          target="_blank"
          rel="noreferrer"
          className="rounded-sm underline underline-offset-2 outline-hidden hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
        >
          {source.name}
        </a>
      </span>
    </p>
  );
};
