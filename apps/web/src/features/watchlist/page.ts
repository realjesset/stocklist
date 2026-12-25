import type { RefObject } from "react";

import type { View } from "@/features/stock/view";
import type { useHeight } from "@/lib/use-height";

import type { Holdings } from "./holdings";

/** What the page hands to the layout for the size of the window. */
export interface PageProps {
  /** The stock on the large chart: where one is always open, or once one was pressed. */
  chosen: string | undefined;
  /** For what stays over the rows while they scroll: those under it cannot be seen. */
  coverRef: ReturnType<typeof useHeight>["measure"];
  /** For the page's `h1`, which takes the focus on the way in. */
  headingRef: RefObject<HTMLHeadingElement | null>;
  holdings: Holdings;
  /** Opens a stock. */
  onChoose: (symbol: string) => void;
  /** Changes what is shown. The range and the kind of chart are the same for all stocks. */
  onView: (change: Partial<View>) => void;
  /** What is asked for. Until that has loaded, a holding's `range` is still another one. */
  view: View;
}
