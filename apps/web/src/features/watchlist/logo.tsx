import { cn } from "cn";
import { useState } from "react";

import { StockIcon } from "@/features/getting-started/pixel/icon";
import { useAppliedTheme } from "@/lib/theme/store";

/** Company logos by symbol, from Elbstream. */
const logoOf = (symbol: string) =>
  `https://api.elbstream.com/logos/symbol/${encodeURIComponent(symbol)}?size=128`;

/** A company's own logo, or the start of its symbol where there is none. */
const CompanyLogo = ({
  className,
  symbol,
}: {
  className?: string;
  symbol: string;
}) => {
  const [failed, setFailed] = useState(false);

  // The line keeps a white logo from running into a white card.
  const tile = cn(
    "relative shrink-0 overflow-hidden rounded-xl after:absolute after:inset-0 after:rounded-[inherit] after:border after:border-foreground/10",
    className
  );
  return failed ? (
    <span
      aria-hidden="true"
      className={cn(
        tile,
        "grid place-items-center bg-secondary font-heading text-xs font-semibold text-secondary-foreground"
      )}
    >
      {symbol.slice(0, 4)}
    </span>
  ) : (
    <span className={cn(tile, "bg-muted")}>
      <img
        src={logoOf(symbol)}
        alt=""
        loading="lazy"
        decoding="async"
        onError={() => {
          setFailed(true);
        }}
        className="size-full object-cover"
      />
    </span>
  );
};

/** The logo in the classic skin, and our own drawing in the pixel one. */
export const Logo = ({
  className,
  symbol,
}: {
  className?: string;
  symbol: string;
}) =>
  useAppliedTheme().skin === "dither" ? (
    <span className={cn("@container shrink-0 p-1", className)}>
      <StockIcon symbol={symbol} className="w-full" />
    </span>
  ) : (
    <CompanyLogo key={symbol} symbol={symbol} className={className} />
  );
