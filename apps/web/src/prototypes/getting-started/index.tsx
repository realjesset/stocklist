import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { useAppliedTheme } from "@/lib/theme/store";
import {
  finishWatchlist,
  resetWatchlist,
  skipWatchlist,
  toggleCategory,
  toggleSymbol,
  useWatchlist,
} from "@/lib/watchlist/store";

import { Classic } from "./classic";
import type { FlowProps, Step } from "./flow";
import { knownCategories, knownSymbols, sectionsOf } from "./model";
import { comeBack, leave, send, settle, snapshot } from "./motion";
import type { Snapshot } from "./motion";
import { Pixel } from "./pixel";

/** Stands in for the page after getting started, which does not exist yet. */
const Finished = ({
  onRestart,
  symbols,
}: {
  onRestart: () => void;
  symbols: readonly string[];
}) => (
  <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
    <h1 className="font-heading text-2xl font-semibold dither:font-normal">
      End of the prototype
    </h1>
    <p className="text-muted-foreground">
      {symbols.length === 0
        ? "Skipped, with nothing on the watchlist."
        : `On the watchlist: ${symbols.join(", ")}`}
    </p>
    <Button variant="outline" onClick={onRestart}>
      Start over
    </Button>
  </main>
);

/**
 * The two steps of getting started. This saves what is picked and moves between the steps; how
 * they look is up to the design of the skin that is on.
 */
export const GettingStarted = ({ step }: { step: Step }) => {
  const router = useRouter();
  const navigate = useNavigate();
  const pixel = useAppliedTheme().skin === "dither";
  const { categories, symbols } = useWatchlist();
  // What is saved can be older than the catalogue: only what is still in it is shown.
  const chosen = useMemo(() => knownCategories(categories), [categories]);
  const picked = useMemo(() => knownSymbols(symbols), [symbols]);
  const [finished, setFinished] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const shownStep = useRef(step);
  const changing = useRef(false);
  const before = useRef<Snapshot>(null);

  const sections = useMemo(() => sectionsOf(chosen), [chosen]);
  // The stocks come from the categories: without any, start from those.
  const lost = step === "stocks" && chosen.size === 0;

  useEffect(() => {
    if (lost) {
      void navigate({
        params: { step: "categories" },
        replace: true,
        to: "/getting-started/$step",
      });
    }
  }, [lost, navigate]);

  // Every way of changing step ends up here, the browser's own back and forward included.
  useEffect(
    () =>
      router.subscribe("onBeforeNavigate", ({ pathChanged }) => {
        if (pathChanged && rootRef.current) {
          before.current = snapshot(rootRef.current);
        }
      }),
    [router]
  );

  // A new step starts at its top, with its heading read out, and with what stayed from the
  // step before carried over to its new place.
  useLayoutEffect(() => {
    if (shownStep.current === step) {
      return;
    }
    shownStep.current = step;
    window.scrollTo({ behavior: "instant", top: 0 });
    const root = rootRef.current;
    const from = before.current;
    before.current = null;
    root?.querySelector("h1")?.focus({ preventScroll: true });
    if (!root || !from) {
      return;
    }
    settle(root, from);
    if (step === "categories") {
      comeBack(root);
    }
  }, [step]);

  const change = async (move: () => Promise<void> | void) => {
    if (changing.current || !rootRef.current) {
      return;
    }
    changing.current = true;
    await leave(rootRef.current);
    await move();
    changing.current = false;
  };

  const flow: FlowProps = {
    chosen,
    onBack: () => {
      if (step === "categories") {
        void navigate({ to: "/" });
        return;
      }
      void change(async () => {
        if (router.history.canGoBack()) {
          router.history.back();
          return;
        }
        // Opened at the stocks: there is no first step to go back to.
        await navigate({
          params: { step: "categories" },
          replace: true,
          to: "/getting-started/$step",
        });
      });
    },
    onFinish: () => {
      finishWatchlist();
      setFinished(true);
    },
    onNext: () => {
      if (chosen.size > 0) {
        void change(async () => {
          await navigate({
            params: { step: "stocks" },
            to: "/getting-started/$step",
          });
        });
      }
    },
    onSkip: () => {
      skipWatchlist();
      setFinished(true);
    },
    onToggleCategory: toggleCategory,
    onToggleStock: (symbol, source) => {
      if (picked.includes(symbol)) {
        toggleSymbol(symbol);
        return;
      }
      const root = rootRef.current;
      // Drawn at once, so that there is a place on the watchlist for the copy to travel to.
      flushSync(() => {
        toggleSymbol(symbol);
      });
      if (source && root) {
        send(root, source, symbol);
      }
    },
    picked,
    sections,
    step,
  };

  if (finished) {
    return (
      <Finished
        symbols={picked}
        onRestart={() => {
          setFinished(false);
          resetWatchlist();
        }}
      />
    );
  }
  if (lost) {
    return <div className="min-h-svh" />;
  }
  return (
    <div ref={rootRef}>
      {pixel ? <Pixel {...flow} /> : <Classic {...flow} />}
    </div>
  );
};
