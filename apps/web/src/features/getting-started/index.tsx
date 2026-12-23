import { useNavigate, useRouter } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { useAppliedTheme } from "@/lib/theme/store";
import {
  finishWatchlist,
  getWatchlist,
  resetWatchlist,
  toggleCategory,
  toggleSymbol,
  useWatchlist,
} from "@/lib/watchlist/store";

import { useCatalogue } from "./catalogue";
import { Classic } from "./classic";
import { bare } from "./flow";
import type { FlowProps, Step } from "./flow";
import { sectionsOf } from "./model";
import { comeBack, leave, placesIn, send, settle } from "./motion";
import type { Places } from "./motion";
import { Pixel } from "./pixel";

/**
 * A button of the new step takes the place of the one that led to it. For this long it cannot be
 * pressed: the second half of a double click is not meant for it.
 */
const SETTLE_MS = 400;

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
      The end, for now
    </h1>
    <p className="text-muted-foreground">
      {symbols.length === 0
        ? "Nothing on the watchlist."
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
  // Only taps change what is saved. An answer that lacks something never takes it off.
  const { categories: saved, symbols: picked } = useWatchlist();
  const catalogue = useCatalogue(picked);
  const { categories, status } = catalogue;
  // Where it was finished: going back to the other step from there goes on with that one.
  const [finishedAt, setFinishedAt] = useState<Step>();

  const rootRef = useRef<HTMLDivElement>(null);
  const shownPath = useRef(bare(router.state.location.pathname));
  const changing = useRef(false);
  const staged = useRef(false);
  const before = useRef<Places>(null);
  const focused = useRef<Element>(null);

  const sections = useMemo(
    () => sectionsOf(categories.filter(({ id }) => saved.includes(id))),
    [categories, saved]
  );
  const chosen = useMemo(
    () => new Set(sections.map(({ category }) => category.id)),
    [sections]
  );
  // The stocks come from the categories: without any, start from those.
  const lost =
    step === "stocks" &&
    (saved.length === 0 || (status === "ready" && chosen.size === 0));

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
  useEffect(() => {
    const stopBefore = router.subscribe(
      "onBeforeNavigate",
      ({ pathChanged }) => {
        if (pathChanged && rootRef.current) {
          before.current = placesIn(rootRef.current);
        }
      }
    );
    // A new step has its heading read out, and what stayed from the step before is carried over
    // to its new place. The router has put the page at its top by now, or going back at where it
    // was left: before that, every place would be measured wrong.
    const stopAfter = router.subscribe("onRendered", ({ toLocation }) => {
      const root = rootRef.current;
      const from = before.current;
      const path = bare(toLocation.pathname);
      before.current = null;
      if (!root || !from || path === shownPath.current) {
        return;
      }
      shownPath.current = path;
      root.querySelector("h1")?.focus({ preventScroll: true });
      settle(root, from);
      if (path.endsWith("/categories")) {
        comeBack(root);
      }
    });
    return () => {
      stopBefore();
      stopAfter();
    };
  }, [router]);

  // Coming from the home page, the link that was pressed is gone and nothing has the focus.
  useEffect(() => {
    if (
      document.activeElement === document.body &&
      router.history.canGoBack()
    ) {
      rootRef.current?.querySelector("h1")?.focus({ preventScroll: true });
    }
  }, [router]);

  // A pick can be gone from the page once it is dropped, and the focus that was on it too.
  useLayoutEffect(() => {
    const was = focused.current;
    focused.current = null;
    if (was && !was.isConnected && document.activeElement === document.body) {
      rootRef.current?.querySelector("h1")?.focus({ preventScroll: true });
    }
  });

  const change = async (move: () => Promise<void>) => {
    const root = rootRef.current;
    if (changing.current || !root) {
      return;
    }
    changing.current = true;
    // On to the other step again, also after it was finished there.
    setFinishedAt(undefined);
    const from = bare(router.state.location.pathname);
    const fades = await leave(root);
    // The browser's own back may have been pressed during the fade: that one counts.
    if (bare(router.state.location.pathname) === from) {
      await Promise.allSettled([move()]);
    }
    window.setTimeout(() => {
      // Sent back to the same step: what faded out stays after all.
      if (bare(router.state.location.pathname) === from) {
        for (const fade of fades) {
          fade.cancel();
        }
      }
      changing.current = false;
    }, SETTLE_MS);
  };

  // The same function every time, so that only the stock that was picked is drawn again.
  const onToggleStock = useCallback(
    (symbol: string, source?: HTMLElement | null) => {
      focused.current = document.activeElement;
      const root = rootRef.current;
      // Only a pick flies, and only where the watchlist can be seen.
      if (
        !root ||
        !source ||
        getWatchlist().symbols.includes(symbol) ||
        !window.matchMedia("(min-width: 64rem)").matches
      ) {
        toggleSymbol(symbol);
        return;
      }
      // Drawn at once, so that there is a place on the watchlist for the copy to travel to.
      flushSync(() => {
        toggleSymbol(symbol);
      });
      send(root, source, symbol);
    },
    []
  );

  const flow: FlowProps = {
    catalogue,
    chosen,
    onBack: () => {
      if (changing.current) {
        return;
      }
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
      if (changing.current) {
        return;
      }
      finishWatchlist();
      setFinishedAt(step);
    },
    onNext: () => {
      if (chosen.size > 0) {
        void change(async () => {
          staged.current = true;
          await Promise.allSettled([
            navigate({
              params: { step: "stocks" },
              to: "/getting-started/$step",
            }),
          ]);
          staged.current = false;
        });
      }
    },
    onToggleCategory: toggleCategory,
    onToggleStock,
    picked,
    sections,
    staged,
    step,
  };

  if (finishedAt === step) {
    return (
      <Finished
        symbols={picked}
        onRestart={() => {
          setFinishedAt(undefined);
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
