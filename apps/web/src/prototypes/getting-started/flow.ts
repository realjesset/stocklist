import type { Section } from "./model";

const STEPS = ["categories", "stocks"] as const;

/** A step of getting started, as it is named in the address. */
export type Step = (typeof STEPS)[number];

export const isStep = (value: string): value is Step =>
  STEPS.some((step) => step === value);

/** How a pick travels to the watchlist: straight there, or by falling. */
export type Flight = "drop" | "fly";

/** What the page hands to the design that is showing. The picks outlive a change of design. */
export interface FlowProps {
  /** Ids of the chosen categories. */
  chosen: ReadonlySet<string>;
  onBack: () => void;
  onFinish: () => void;
  onNext: () => void;
  onSkip: () => void;
  onToggleCategory: (id: string) => void;
  /** With a `source`, a copy of it travels to the symbol's place on the watchlist. */
  onToggleStock: (
    symbol: string,
    source?: HTMLElement | null,
    flight?: Flight
  ) => void;
  /** Symbols on the watchlist, newest first. */
  picked: readonly string[];
  /** The chosen categories with their stocks. */
  sections: readonly Section[];
  step: Step;
}
