import { cn } from "cn";

import type { Step } from "../flow";
import { Loading } from "./loading";
import { FIRST_INTRO, NO_INTRO, Shell, navButton, nextButton } from "./shell";
import { Bar, Wave } from "./waiting";

const BlankButton = ({ className }: { className: string }) => (
  <Wave className={cn("flex items-center", navButton)}>
    <Bar late className={className} />
  </Wave>
);

/**
 * The classic page until its code has loaded: its frame with the words that are known by then,
 * and bars for the rest, where the page will have them. The route shows it, so it is in the
 * main bundle and takes nothing from the page. The orbit skin's first step looks nothing like
 * it: there is only the background there.
 */
export const Pending = ({ step }: { step: Step }) => {
  const first = step === "categories";

  return (
    <div className={cn(first && "orbit:hidden")}>
      <Shell
        step={step}
        intro={first ? FIRST_INTRO : NO_INTRO}
        nav={
          <>
            <BlankButton className={first ? "w-17" : "w-28"} />
            {first && <BlankButton className="w-8" />}
          </>
        }
        actions={
          <Wave className={nextButton}>
            <Bar late className="block size-full rounded-lg" />
          </Wave>
        }
      >
        <Loading silent step={step} />
      </Shell>
    </div>
  );
};
