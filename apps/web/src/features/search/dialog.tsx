import { Dialog } from "@base-ui/react/dialog";
import { useCallback, useEffect, useRef } from "react";

import { useOpenStock } from "@/features/stock/use-view";
import { OPEN_STOCK_ID } from "@/features/stock/view";
import type { Stock } from "@/lib/api/queries";

import { isSearchOpen, setSearchOpen, useSearchOpen } from "./open";
import { StockSearch } from "./stock-search";
import { remember } from "./suggestions";

/** The search over whatever page is on, for a large window. A smaller one has a page for it. */
export const SearchDialog = () => {
  const { open } = useOpenStock();
  const inputRef = useRef<HTMLInputElement>(null);
  const chosenRef = useRef(false);

  // Gone with the size of the window, or with the page: it does not come up again by itself.
  useEffect(
    () => () => {
      setSearchOpen(false);
    },
    []
  );

  const onOpen = useCallback(
    (stock: Stock) => {
      // While it fades out, results can still come in for an Enter from before.
      if (!isSearchOpen()) {
        return;
      }
      chosenRef.current = true;
      setSearchOpen(false);
      remember(stock);
      open(stock.symbol);
    },
    [open]
  );

  return (
    <Dialog.Root open={useSearchOpen()} onOpenChange={setSearchOpen}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-60 bg-black/42 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0 dark:bg-black/62" />
        {/* Its top stays where it is, however many results there are. */}
        <Dialog.Popup
          initialFocus={inputRef}
          // To the stock that was chosen, or back to where it was.
          finalFocus={() => {
            const chosen = chosenRef.current;
            chosenRef.current = false;
            return (
              (chosen
                ? document.querySelector<HTMLElement>(`#${OPEN_STOCK_ID}`)
                : null) ?? true
            );
          }}
          className="fixed top-[12vh] left-1/2 z-60 flex max-h-[min(34rem,calc(100dvh-12vh-2rem))] w-160 max-w-[calc(100vw-2rem)] -translate-x-1/2 flex-col overflow-hidden rounded-2xl bg-popover text-popover-foreground shadow-2xl ring-1 ring-foreground/10 outline-hidden transition-[opacity,scale] duration-150 data-ending-style:scale-97 data-ending-style:opacity-0 data-ending-style:duration-100 data-starting-style:scale-97 data-starting-style:opacity-0 motion-reduce:scale-100!"
        >
          <Dialog.Title className="sr-only">Search stocks</Dialog.Title>
          <StockSearch inDialog inputRef={inputRef} onOpen={onOpen} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
