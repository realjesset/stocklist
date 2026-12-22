import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useId } from "react";
import type { ReactNode } from "react";

import { Button } from "@/components/ui/button";

import type { FlowProps } from "../flow";

const quiet = "h-11 px-2 text-sm text-muted-foreground";

export const Heading = ({ intro, title }: { intro: string; title: string }) => (
  <div className="flex flex-col gap-1.5">
    <h1
      tabIndex={-1}
      className="font-heading text-[1.75rem] leading-[1.1] text-balance uppercase outline-hidden max-[22.4rem]:text-2xl lg:text-4xl"
    >
      {title}
    </h1>
    <p className="max-w-prose text-sm text-pretty text-muted-foreground lg:text-base">
      {intro}
    </p>
  </div>
);

/**
 * What the ideas share: the way back and out on top, and along the bottom the way on, which
 * stops short of the theme switcher.
 */
export const Frame = ({
  children,
  className,
  flow: { chosen, onBack, onFinish, onNext, onSkip, picked, sections, step },
}: {
  children: ReactNode;
  className?: string;
  flow: FlowProps;
}) => {
  const statusId = useId();
  const first = step === "categories";
  const count = first ? chosen.size : picked.length;
  const names = first ? sections.map(({ category }) => category.name) : picked;
  const finish = count === 0 ? "Skip for now" : `Finish with ${count}`;

  return (
    <main
      className={cn(
        "flex min-h-(--screen) flex-col px-4 pt-1 pb-24 lg:px-10 lg:pt-4 lg:pb-21",
        className
      )}
    >
      <div className="-mx-2 flex items-center justify-between">
        <Button variant="ghost" className={quiet} onClick={onBack}>
          <HugeiconsIcon
            icon={ArrowLeft01Icon}
            strokeWidth={2}
            data-icon="inline-start"
          />
          {first ? "Back" : "Categories"}
        </Button>
        {first && (
          <Button
            variant="ghost"
            className={cn(quiet, "text-foreground")}
            onClick={onSkip}
          >
            Skip
          </Button>
        )}
      </div>
      {children}
      <div className="fixed inset-x-0 bottom-0 z-40 flex flex-col border-t-2 bg-background px-4 pt-3 pb-4 lg:h-21 lg:flex-row lg:items-center lg:justify-end lg:px-10 lg:py-0">
        <output id={statusId} className="sr-only">
          {count === 0
            ? "Nothing picked."
            : `${count} picked: ${names.join(", ")}`}
        </output>
        <Button
          size="lg"
          variant={!first && count === 0 ? "outline" : "default"}
          aria-disabled={first && count === 0}
          aria-describedby={statusId}
          onClick={first ? onNext : onFinish}
          className="h-13 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 max-lg:mr-27 max-[22.4rem]:px-3 max-[22.4rem]:text-base lg:mr-24 lg:min-w-56"
        >
          {first ? "Next" : finish}
          <HugeiconsIcon
            icon={ArrowRight01Icon}
            strokeWidth={2}
            data-icon="inline-end"
          />
        </Button>
      </div>
    </main>
  );
};
