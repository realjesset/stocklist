import type { RefObject } from "react";

import type { Catalogue, Histories } from "./catalogue";
import type { Section } from "./model";

const STEPS = ["categories", "stocks"] as const;

/** A step of getting started, as it is named in the address. */
export type Step = (typeof STEPS)[number];

export const isStep = (value: string): value is Step =>
  STEPS.some((step) => step === value);

/** To the router, an address with a slash at the end is the same one. */
export const bare = (pathname: string) => pathname.replace(/\/+$/u, "");

/** What the page hands to the skin that is on. The picks outlive a change of skin. */
export interface FlowProps {
  /** What there is to pick from. */
  catalogue: Catalogue;
  /** Ids of the chosen categories. */
  chosen: ReadonlySet<string>;
  /**
   * For the stocks in the sections, and only asked for by a step that draws charts. When they
   * did not load, the catalogue is incomplete, and its `onRetry` asks for them again.
   */
  histories: Histories;
  onBack: () => void;
  /** Leaves getting started, with something picked or without. */
  onFinish: () => void;
  onNext: () => void;
  onToggleCategory: (id: string) => void;
  /** With a `source`, a copy of it travels to the symbol's place on the watchlist. */
  onToggleStock: (symbol: string, source?: HTMLElement | null) => void;
  /** Symbols on the watchlist, newest first. */
  picked: readonly string[];
  /** The chosen categories with their stocks. */
  sections: readonly Section[];
  /**
   * On while Next leads to the stocks, so to their top: what is below the window can be drawn a
   * moment later. Any other way there, the browser may have a place further down to return to.
   */
  staged: RefObject<boolean>;
  step: Step;
}
