import { Add01Icon, Share08Icon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useRouter } from "@tanstack/react-router";
import { cn } from "cn";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import { isFull, toggleSymbol, useWatchlist } from "@/lib/watchlist/store";

/* What can be done with the open stock. */

/** Puts the stock on the watchlist, or takes it off. It stays open either way. */
export const WatchButton = ({
  className,
  symbol,
}: {
  className?: string;
  symbol: string;
}) => {
  const watchlist = useWatchlist();
  const isOn = watchlist.symbols.includes(symbol);
  const noRoom = !isOn && isFull(watchlist);
  const toAdd = noRoom ? "Your watchlist is full" : "Add to watchlist";

  return (
    <Button
      variant={isOn ? "secondary" : "default"}
      disabled={noRoom}
      onClick={() => {
        toggleSymbol(symbol);
      }}
      // Its name says what is so, and this what a press does.
      title={isOn ? "Take it off your watchlist" : undefined}
      className={cn("h-11 rounded-xl", className)}
    >
      <HugeiconsIcon
        key={String(isOn)}
        icon={isOn ? Tick02Icon : Add01Icon}
        strokeWidth={2}
        data-icon="inline-start"
        className="animate-in duration-200 zoom-in-50 motion-reduce:animate-none"
      />
      {isOn ? "On your watchlist" : toAdd}
    </Button>
  );
};

/** How long it says that the link was copied. */
const SAID_MS = 2200;

/** Copies a link to the stock as it is shown, which works for anyone. */
export const ShareButton = ({
  className,
  symbol,
}: {
  className?: string;
  symbol: string;
}) => {
  const router = useRouter();
  const [said, setSaid] = useState("");

  useEffect(() => {
    const timer =
      said === ""
        ? undefined
        : window.setTimeout(() => {
            setSaid("");
          }, SAID_MS);
    return () => {
      window.clearTimeout(timer);
    };
  }, [said]);

  const onShare = async () => {
    const { href } = router.buildLocation({
      search: (before) => ({ ...before, stock: symbol }),
      to: "/watchlist",
    });
    try {
      await navigator.clipboard.writeText(
        new URL(href, window.location.origin).href
      );
      setSaid("Link copied");
    } catch {
      // Not allowed, or not there: browsers only have it on secure pages.
      setSaid("The link could not be copied");
    }
  };

  return (
    <div className={cn("relative shrink-0", className)}>
      <button
        type="button"
        aria-label={`Copy a link to ${symbol}`}
        title="Copy link"
        onClick={() => {
          void onShare();
        }}
        className="grid size-11 place-items-center rounded-full bg-muted outline-hidden transition-colors duration-150 hover:bg-secondary focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
      >
        <HugeiconsIcon icon={Share08Icon} strokeWidth={2} className="size-5" />
      </button>
      <output className="pointer-events-none absolute top-full right-0 z-20 mt-2">
        {said && (
          <span className="block animate-in rounded-md bg-foreground px-2.5 py-1 text-sm whitespace-nowrap text-background duration-150 fade-in slide-in-from-top-1 motion-reduce:animate-none">
            {said}
          </span>
        )}
      </output>
    </div>
  );
};
