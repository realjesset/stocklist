import { ArrowLeft01Icon, ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { Button } from "@/components/ui/button";

import type { OnboardingProps } from "../contract";
import { CATEGORIES } from "../data";
import { CategoryTile } from "./category-tile";
import { ReviewStep } from "./review-step";

import "./styles.css";
import { useFlipGrid } from "./use-flip-grid";
import { DesktopWatchlistSlip, MobileStickyBar } from "./watchlist-panel";
import type { LastPickEvent } from "./watchlist-panel";

type Step = "browse" | "review";

const NeonOnboarding = ({ onBack, onDone }: OnboardingProps) => {
  const [step, setStep] = useState<Step>("browse");
  const [openId, setOpenId] = useState<string | null>(null);
  const [pickedSymbols, setPickedSymbols] = useState<string[]>([]);
  const [lastPick, setLastPick] = useState<LastPickEvent | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [restoreFocusOnClose, setRestoreFocusOnClose] = useState(false);

  const browseHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousStepRef = useRef<Step>(step);
  const pickSeqRef = useRef(0);

  const pickedSet = useMemo(() => new Set(pickedSymbols), [pickedSymbols]);

  const { captureBeforeChange, registerItem, registerSurface, registerTitle } =
    useFlipGrid(openId);

  // Move focus to the browse heading when returning from the review step.
  useEffect(() => {
    if (step === "browse" && previousStepRef.current === "review") {
      browseHeadingRef.current?.focus({ preventScroll: true });
    }
    previousStepRef.current = step;
  }, [step]);

  const handleOpenCategory = useCallback(
    (id: string) => {
      captureBeforeChange();
      setRestoreFocusOnClose(false);
      setOpenId(id);
      const target = CATEGORIES.find((category) => category.id === id);
      if (target) {
        setAnnouncement(
          `${target.name} opened, showing 6 of ${target.symbols.length} stocks.`
        );
      }
    },
    [captureBeforeChange]
  );

  const handleCloseCategory = useCallback(() => {
    if (openId === null) {
      return;
    }
    const closing = CATEGORIES.find((category) => category.id === openId);
    captureBeforeChange();
    setRestoreFocusOnClose(true);
    setOpenId(null);
    if (closing) {
      setAnnouncement(`${closing.name} closed.`);
    }
  }, [captureBeforeChange, openId]);

  // Escape folds any open market in place and restores focus to its tile.
  useEffect(() => {
    const controller = new AbortController();
    if (step === "browse" && openId !== null) {
      window.addEventListener(
        "keydown",
        (event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            handleCloseCategory();
          }
        },
        { signal: controller.signal }
      );
    }
    return () => {
      controller.abort();
    };
  }, [handleCloseCategory, openId, step]);

  const handleToggleStock = useCallback((symbol: string) => {
    setPickedSymbols((current) => {
      const exists = current.includes(symbol);
      if (exists) {
        const next = current.filter((item) => item !== symbol);
        setAnnouncement(
          `Removed ${symbol} from watchlist. ${next.length} selected.`
        );
        return next;
      }
      const next = [...current, symbol];
      pickSeqRef.current += 1;
      setLastPick({ seq: pickSeqRef.current, symbol });
      setAnnouncement(`Added ${symbol} to watchlist. ${next.length} selected.`);
      return next;
    });
  }, []);

  const handleRemoveStock = useCallback((symbol: string) => {
    setPickedSymbols((current) => {
      const next = current.filter((item) => item !== symbol);
      setAnnouncement(
        `Removed ${symbol} from watchlist. ${next.length} selected.`
      );
      return next;
    });
  }, []);

  const handleSkip = useCallback(() => {
    onDone([]);
  }, [onDone]);

  const handleReview = useCallback(() => {
    setStep("review");
  }, []);

  const pickedCount = pickedSymbols.length;

  return (
    <main className="neon-onb min-h-(--screen) w-full overflow-x-clip">
      <div aria-live="polite" aria-atomic="true" className="sr-only">
        {announcement}
      </div>

      {step === "review" ? (
        <ReviewStep
          pickedSymbols={pickedSymbols}
          onBack={() => {
            setStep("browse");
          }}
          onRemove={handleRemoveStock}
          onFinish={onDone}
        />
      ) : (
        <>
          <MobileStickyBar
            backLabel="Back"
            lastPick={pickedCount > 0 ? lastPick : null}
            onBack={onBack}
            primaryLabel={pickedCount > 0 ? `Review (${pickedCount})` : "Skip"}
            primaryVariant={pickedCount > 0 ? "default" : "outline"}
            onPrimary={pickedCount > 0 ? handleReview : handleSkip}
          />

          <div className="mx-auto grid w-full max-w-7xl grid-cols-1 items-start gap-8 px-4 pt-5 pb-28 sm:px-6 lg:grid-cols-[minmax(0,1fr)_21rem] lg:px-8 lg:pt-8 lg:pb-12 xl:grid-cols-[minmax(0,1fr)_22rem] xl:gap-10">
            <div className="flex min-w-0 flex-col gap-5">
              {/* Desktop top utility row */}
              <div className="hidden items-center justify-between gap-3 lg:flex">
                <button
                  type="button"
                  onClick={onBack}
                  className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none dither:font-heading dither:text-xs dither:font-normal dither:tracking-wide dither:uppercase"
                >
                  <HugeiconsIcon
                    icon={ArrowLeft01Icon}
                    strokeWidth={2}
                    className="size-4"
                  />
                  Back
                </button>

                <span className="text-xs font-medium text-muted-foreground tabular-nums">
                  {pickedCount > 0
                    ? `${pickedCount} picked · ${CATEGORIES.length} markets`
                    : `${CATEGORIES.length} markets`}
                </span>
              </div>

              {/* Editorial heading */}
              <header className="flex flex-col gap-1.5">
                <h1
                  ref={browseHeadingRef}
                  tabIndex={-1}
                  className="font-heading text-2xl leading-tight font-semibold tracking-tight text-foreground outline-none sm:text-3xl dither:font-normal dither:tracking-wide dither:uppercase"
                >
                  Choose your markets
                </h1>
                <p className="max-w-xl text-sm text-muted-foreground sm:text-base">
                  Open any market to pick stocks in place. Skip to start with an
                  empty watchlist.
                </p>
              </header>

              {/* In-place morphing category index with grid-flow-dense to prevent row gaps */}
              <section
                aria-label="Markets"
                className="grid grid-flow-dense grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
              >
                {CATEGORIES.map((category, index) => (
                  <CategoryTile
                    key={category.id}
                    category={category}
                    index={index}
                    isOpen={openId === category.id}
                    nextCategory={CATEGORIES[index + 1] ?? null}
                    pickedSet={pickedSet}
                    focusTriggerOnClose={restoreFocusOnClose}
                    onOpen={handleOpenCategory}
                    onClose={handleCloseCategory}
                    onToggleStock={handleToggleStock}
                    tileRef={registerItem(category.id)}
                    surfaceRef={registerSurface(category.id)}
                    titleRef={registerTitle(category.id)}
                  />
                ))}
              </section>

              {/* Mobile end-of-list inline footer well clear of the ThemeSwitcher */}
              <div className="flex flex-col gap-2 pt-2 lg:hidden">
                {pickedCount > 0 ? (
                  <>
                    <Button
                      type="button"
                      size="lg"
                      onClick={handleReview}
                      className="w-full"
                    >
                      Review watchlist ({pickedCount})
                      <HugeiconsIcon
                        icon={ArrowRight01Icon}
                        strokeWidth={2}
                        data-icon="inline-end"
                      />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={handleSkip}
                      className="w-full text-muted-foreground"
                    >
                      Skip and start empty
                    </Button>
                  </>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="lg"
                    onClick={handleSkip}
                    className="w-full"
                  >
                    Skip and start with an empty watchlist
                    <HugeiconsIcon
                      icon={ArrowRight01Icon}
                      strokeWidth={2}
                      data-icon="inline-end"
                    />
                  </Button>
                )}
              </div>
            </div>

            <DesktopWatchlistSlip
              pickedSymbols={pickedSymbols}
              lastPick={lastPick}
              onRemove={handleRemoveStock}
              onContinue={handleReview}
              onSkip={handleSkip}
            />
          </div>
        </>
      )}
    </main>
  );
};

export default NeonOnboarding;
