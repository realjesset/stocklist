import { useNavigate, useRouter } from "@tanstack/react-router";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
} from "react";
import { flushSync } from "react-dom";

import { useAppliedTheme } from "@/lib/theme/store";
import {
  getWatchlist,
  isFull,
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
import { Orbit } from "./orbit";
import { useUnable } from "./orbit/drawable";
import { forgetGuest } from "./orbit/guest";
import { Swipe } from "./orbit/swipe";

declare module "@tanstack/react-router" {
  interface HistoryState {
    /** On the stocks: Next led here, so the categories are one step back. */
    fromCategories?: boolean;
  }
}

/**
 * A button of the new step takes the place of the one that led to it. For this long it cannot be
 * pressed: the second half of a double click is not meant for it.
 */
const SETTLE_MS = 400;

/**
 * Choosing, in two steps. This saves what is picked and moves between the steps; how they look is
 * up to the design of the skin that is on.
 */
export const Picker = ({
  onFinish,
  step,
}: {
  /** Leaves getting started, with something picked or without. */
  onFinish: () => void;
  step: Step;
}) => {
  const router = useRouter();
  const navigate = useNavigate();
  // Where the carousel cannot be drawn, the classic skin stands in for both steps.
  const wantsOrbit = useAppliedTheme().skin === "orbit";
  const unable = useUnable(wantsOrbit);
  const orbit = wantsOrbit && !unable;
  // Only taps change what is saved. An answer that lacks something never takes it off.
  const { categories: saved, symbols: picked } = useWatchlist();
  const loaded = useCatalogue(picked);
  const { categories, status } = loaded;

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

  // What came along from the home page was for the carousel, which the classic skin has not.
  useEffect(() => {
    if (!orbit) {
      forgetGuest();
    }
  }, [orbit]);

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
    catalogue: {
      ...loaded,
      onRetry: () => {
        // The button that was pressed goes away.
        rootRef.current?.querySelector("h1")?.focus({ preventScroll: true });
        loaded.onRetry();
      },
    },
    chosen,
    onBack: () => {
      if (changing.current) {
        return;
      }
      if (step === "categories") {
        void navigate({ to: getWatchlist().done ? "/watchlist" : "/" });
        return;
      }
      void change(async () => {
        if (router.state.location.state.fromCategories === true) {
          router.history.back();
          return;
        }
        // Come from elsewhere, like the watchlist: the first step is not what is behind this one.
        await navigate({
          params: { step: "categories" },
          replace: true,
          to: "/getting-started/$step",
        });
      });
    },
    onFinish: () => {
      if (!changing.current) {
        onFinish();
      }
    },
    onNext: () => {
      if (chosen.size > 0) {
        void change(async () => {
          staged.current = true;
          await Promise.allSettled([
            navigate({
              params: { step: "stocks" },
              state: { fromCategories: true },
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

  if (lost) {
    return <div className="min-h-svh" />;
  }
  const OrbitStep = step === "categories" ? Orbit : Swipe;
  return (
    <div ref={rootRef}>
      {orbit ? <OrbitStep {...flow} /> : <Classic {...flow} />}
      {isFull(picked) && (
        <output className="fixed inset-x-4 top-[calc(0.75rem+env(safe-area-inset-top))] z-60 mx-auto w-fit rounded-lg bg-foreground px-4 py-2 text-center text-sm text-background shadow-lg">
          Your watchlist is full. Take a stock off to add another.
        </output>
      )}
    </div>
  );
};
