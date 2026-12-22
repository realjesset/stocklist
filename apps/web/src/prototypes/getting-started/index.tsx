import { useNavigate, useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { flushSync } from "react-dom";

import { Button } from "@/components/ui/button";
import { useAppliedTheme } from "@/lib/theme/store";

import { Classic } from "./classic";
import type { FlowProps, Step } from "./flow";
import { sectionsOf } from "./model";
import { comeBack, leave, send, settle, snapshot } from "./motion";
import type { Snapshot } from "./motion";
import { IdeaBar } from "./pixel/idea-bar";
import { IDEAS } from "./pixel/ideas";
import type { IdeaId } from "./pixel/ideas";
import { PixelIdea } from "./pixel/pixel-idea";

const toggled = <T,>(set: ReadonlySet<T>, value: T) => {
  const next = new Set(set);
  if (!next.delete(value)) {
    next.add(value);
  }
  return next;
};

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
 * The two steps of getting started. This holds what was picked and moves between the steps;
 * how they look is up to the classic design or, in the pixel skin, the idea that is chosen in
 * the bar on top.
 */
export const GettingStarted = ({
  idea,
  step,
}: {
  idea: IdeaId;
  step: Step;
}) => {
  const router = useRouter();
  const navigate = useNavigate();
  const pixel = useAppliedTheme().skin === "dither";
  const [chosen, setChosen] = useState<ReadonlySet<string>>(() => new Set());
  const [picked, setPicked] = useState<readonly string[]>([]);
  const [finished, setFinished] = useState<readonly string[]>();

  const rootRef = useRef<HTMLDivElement>(null);
  const shownStep = useRef(step);
  const changing = useRef(false);
  const before = useRef<Snapshot>(null);

  const sections = useMemo(() => sectionsOf(chosen), [chosen]);
  // The stocks come from the categories: without any, as after a reload, start from those.
  const lost = step === "stocks" && chosen.size === 0;

  useEffect(() => {
    if (lost) {
      void navigate({
        params: { step: "categories" },
        replace: true,
        search: { idea },
        to: "/getting-started/$step",
      });
    }
  }, [idea, lost, navigate]);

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
      void change(() => {
        router.history.back();
      });
    },
    onFinish: () => {
      setFinished(picked);
    },
    onNext: () => {
      if (chosen.size > 0) {
        void change(async () => {
          await navigate({
            params: { step: "stocks" },
            search: { idea },
            to: "/getting-started/$step",
          });
        });
      }
    },
    onSkip: () => {
      setFinished([]);
    },
    onToggleCategory: (id) => {
      setChosen(toggled(chosen, id));
    },
    onToggleStock: (symbol, source, flight = "fly") => {
      if (picked.includes(symbol)) {
        setPicked(picked.filter((held) => held !== symbol));
        return;
      }
      const root = rootRef.current;
      // Drawn at once, so that there is a place on the watchlist for the copy to travel to.
      flushSync(() => {
        setPicked([symbol, ...picked]);
      });
      if (source && root) {
        send(root, source, symbol, flight);
      }
    },
    picked,
    sections,
    step,
  };

  if (finished) {
    return (
      <Finished
        symbols={finished}
        onRestart={() => {
          setFinished(undefined);
          setPicked([]);
          setChosen(new Set());
        }}
      />
    );
  }
  if (lost) {
    return <div className="min-h-svh" />;
  }
  return (
    <div
      ref={rootRef}
      className={pixel ? "[--screen:calc(100svh-2.5rem)]" : "[--screen:100svh]"}
    >
      {pixel ? (
        <>
          <IdeaBar ideas={IDEAS} current={idea} step={step} />
          <PixelIdea key={idea} idea={idea} flow={flow} />
        </>
      ) : (
        <Classic {...flow} />
      )}
    </div>
  );
};
