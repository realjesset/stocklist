import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";

import { setSearchOpen, useSearchOpen } from "@/features/search/open";
import { MOD } from "@/features/search/shortcut";

/** Opens the search, from the header of the scene. */
export const SearchButton = ({ className }: { className?: string }) => (
  <button
    type="button"
    data-search=""
    aria-haspopup="dialog"
    aria-expanded={useSearchOpen()}
    aria-keyshortcuts="Meta+K Control+K"
    onClick={(event) => {
      // Safari does not focus a button that is pressed, and the dialog gives the focus back.
      event.currentTarget.focus();
      setSearchOpen(true);
    }}
    className={cn(
      "tide-search flex h-11 shrink-0 items-center gap-2 rounded-full pr-4 pl-3.5 font-bold outline-hidden",
      className
    )}
  >
    <HugeiconsIcon icon={Search01Icon} strokeWidth={2.5} className="size-5" />
    Search
    <span aria-hidden="true" className="text-sm font-medium opacity-70">
      {MOD === "⌘" ? "⌘K" : "Ctrl K"}
    </span>
  </button>
);
