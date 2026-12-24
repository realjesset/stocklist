import { ArrowLeft02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link } from "@tanstack/react-router";
import { cn } from "cn";

import { buttonVariants } from "@/components/ui/button";

/** The way back on a large window, which has no `AppNav`. */
export const ToWatchlist = () => (
  <Link
    to="/watchlist"
    className={cn(
      buttonVariants({ variant: "ghost" }),
      "mb-3 -ml-3 h-11 max-lg:hidden"
    )}
  >
    <HugeiconsIcon
      icon={ArrowLeft02Icon}
      strokeWidth={2}
      data-icon="inline-start"
    />
    Watchlist
  </Link>
);
