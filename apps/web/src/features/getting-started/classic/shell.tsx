import type { ReactNode } from "react";

import type { Step } from "../flow";

const HEADINGS: Record<Step, string> = {
  categories: "What are you interested in?",
  stocks: "Pick the ones to watch",
};

export const FIRST_INTRO =
  "Pick a few. Next, you choose what to watch from each.";

/** Keeps the line of an introduction that is not known yet: nothing moves when it is. */
export const NO_INTRO = "\u00A0";

/** A quiet button at the top: the way back, or past all of it. */
export const navButton = "h-11 px-2 text-base font-medium";

/** The button that leads on. */
export const nextButton = "h-13 max-lg:mr-27 lg:min-w-56 lg:self-start";

/**
 * The frame of the classic page: what leads in a column at the side of a large window, the rows
 * beside it, and the way on along the bottom. The page fills it, and so does what the route
 * shows until the page's code has loaded (pending.tsx): the two are in the same places.
 */
export const Shell = ({
  actions,
  children,
  intro,
  nav,
  side,
  step,
}: {
  /**
   * Along the bottom: of the side column on a large window, and of the whole of a small one,
   * where it stops short of the theme switcher. It comes after the choices.
   */
  actions: ReactNode;
  /** The rows of the step. */
  children: ReactNode;
  intro: ReactNode;
  nav: ReactNode;
  side?: ReactNode;
  step: Step;
}) => (
  <main className="min-h-svh w-full pt-[env(safe-area-inset-top)] pr-[env(safe-area-inset-right)] pl-[env(safe-area-inset-left)] lg:grid lg:grid-cols-[26rem_minmax(0,1fr)]">
    <div className="flex flex-col gap-3 px-4 pt-2 lg:sticky lg:top-0 lg:col-start-1 lg:row-start-1 lg:h-svh lg:gap-6 lg:self-start lg:overflow-y-auto lg:pt-8 lg:pb-27 lg:pl-10">
      <div className="-mr-2 -ml-3.5 flex items-center justify-between">
        {nav}
      </div>
      <div className="flex flex-col gap-2 lg:gap-4">
        <h1
          tabIndex={-1}
          className="font-heading text-3xl leading-[1.1] font-semibold tracking-tight text-balance outline-hidden lg:text-5xl"
        >
          {HEADINGS[step]}
        </h1>
        <p className="max-w-prose text-pretty text-muted-foreground lg:text-lg">
          {intro}
        </p>
      </div>
      {side}
    </div>
    <div className="px-4 pt-3 pb-[calc(7rem+env(safe-area-inset-bottom))] lg:pt-8 lg:pr-10 lg:pb-24 lg:pl-12">
      {children}
    </div>
    <div className="fixed inset-x-0 bottom-0 z-40 flex flex-col border-t bg-background pt-3 pr-[calc(1rem+env(safe-area-inset-right))] pb-[calc(1rem+env(safe-area-inset-bottom))] pl-[calc(1rem+env(safe-area-inset-left))] lg:sticky lg:z-auto lg:col-start-1 lg:row-start-1 lg:self-end lg:border-t-0 lg:pt-4 lg:pr-4 lg:pb-[calc(2rem+env(safe-area-inset-bottom))] lg:pl-10">
      {actions}
    </div>
  </main>
);
