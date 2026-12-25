import { Search01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";

import { Key } from "./key";
import { setSearchOpen, useSearchOpen } from "./open";
import { MOD } from "./shortcut";

/** Opens the search dialog. It looks like the field that is in there. */
export const SearchButton = () => (
  <button
    type="button"
    aria-haspopup="dialog"
    aria-expanded={useSearchOpen()}
    aria-keyshortcuts="Meta+K Control+K"
    onClick={(event) => {
      // Safari does not focus a button that is pressed, and the dialog gives the focus back.
      event.currentTarget.focus();
      setSearchOpen(true);
    }}
    className="flex h-11 w-full items-center gap-3 rounded-xl border border-input bg-card pr-2.5 pl-3.5 text-muted-foreground outline-hidden transition-colors duration-150 hover:border-foreground/40 focus-visible:ring-3 focus-visible:ring-ring/50 motion-reduce:transition-none"
  >
    <HugeiconsIcon icon={Search01Icon} strokeWidth={2} className="size-5" />
    Search stocks
    <span aria-hidden="true" className="ml-auto flex gap-1">
      <Key>{MOD}</Key>
      <Key>K</Key>
    </span>
  </button>
);
