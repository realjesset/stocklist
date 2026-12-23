import { cn } from "cn";

import type { Category } from "@/lib/api/queries";

/** Whom the lists of stocks come from. Their licence asks for this line and its links. */
export const Credits = ({
  categories,
  className,
}: {
  categories: readonly Category[];
  className?: string;
}) => {
  const credited = categories.flatMap(({ id, name, source }) =>
    source ? [{ id, name, source }] : []
  );
  if (credited.length === 0) {
    return null;
  }
  const owners = new Set(
    credited.map(({ source }) => `${source.name} (${source.licence})`)
  );

  return (
    <p className={cn("text-xs text-pretty text-muted-foreground", className)}>
      <span>
        Stock lists by {[...owners].join(", ")}:{" "}
        {credited.map(({ id, name, source }, index) => (
          <span key={id}>
            {index > 0 && ", "}
            <a
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="rounded-sm underline underline-offset-2 outline-hidden hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {name}
            </a>
          </span>
        ))}
      </span>
    </p>
  );
};
