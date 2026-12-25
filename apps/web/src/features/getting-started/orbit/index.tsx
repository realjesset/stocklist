import "./orbit.css";
import { PlusSignIcon, Tick02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Ref } from "react";

import type { Category } from "@/lib/api/queries";
import { showTier } from "@/lib/effects/quality";
import { useAppliedTheme } from "@/lib/theme/store";
import type { Mode } from "@/lib/theme/store";

import type { FlowProps } from "../flow";
import { performanceOf, previewOf } from "../model";
import { Arrow, Dock, Next } from "./controls";
import { markUnable } from "./drawable";
import { Stamp, Tickers, Top, Unready } from "./frame";
import { dismissGuest, guestId, hostGuest } from "./guest";
import { isOwnKey } from "./keys";
import { dress, lookOf, vars } from "./looks";
import { startIn } from "./start";
import { useScene } from "./use-scene";

const TITLE = "What are you interested in?";
/** Categories per second at which the letters are squeezed the most. */
const FULL_SPEED = 7;

/** What is in the category, and how it did. */
const lineOf = (
  { stocks }: Category,
  prices: FlowProps["catalogue"]["prices"]
) => {
  if (!stocks) {
    return "Not available right now";
  }
  const average = performanceOf(stocks, prices)?.average.text;
  return average === undefined
    ? previewOf(stocks)
    : `${previewOf(stocks)} · ${average} on average`;
};

/** Its name, letter by letter. They come in from the side that the wheel turns from. */
const Name = ({
  category: { id, name },
  cheer,
  ref,
}: {
  category: Category;
  cheer: boolean;
  ref: Ref<HTMLHeadingElement>;
}) => (
  <h2
    ref={ref}
    data-flip={`name:${id}`}
    data-cheer={cheer ? "" : undefined}
    style={vars({ "--letters": Math.max(6, name.length) })}
    className="orbit-name font-heading leading-none font-extrabold tracking-tight whitespace-nowrap"
  >
    <span className="sr-only">{name}</span>
    <span key={id} aria-hidden="true">
      {Array.from(name, (letter, at) => (
        <span key={at} style={vars({ "--at": at })} className="orbit-letter">
          <span>{letter}</span>
        </span>
      ))}
    </span>
  </h2>
);

/** The carousel, once there are categories. */
const Carousel = ({ flow, mode }: { flow: FlowProps; mode: Mode }) => {
  const {
    catalogue: { categories, prices },
    chosen,
    onBack,
    onFinish,
    onToggleCategory,
  } = flow;
  // Not its place in the list, which can change when that is fetched again. Back from the
  // stocks, it is where the last pick was made.
  const [frontId, setFrontId] = useState(() => startIn(categories));
  /** The category that was picked a moment ago, for as long as it stays in front. */
  const [cheered, setCheered] = useState<string>();
  const rootRef = useRef<HTMLDivElement>(null);
  const nameRef = useRef<HTMLHeadingElement>(null);

  // Before the first paint, and long before the scene is there: the stylesheet goes by the tier.
  useLayoutEffect(showTier, []);

  const names = categories.map(({ id }) => id).join(",");
  const ids = useMemo(() => names.split(","), [names]);
  const front = Math.max(
    0,
    categories.findIndex(({ id }) => id === frontId)
  );
  const category = categories[front];

  const toggle = () => {
    // One that was picked before can still be dropped.
    if (!category || (category.stocks === null && !chosen.has(category.id))) {
      return;
    }
    const picking = !chosen.has(category.id);
    if (picking && "vibrate" in navigator) {
      navigator.vibrate(12);
    }
    setCheered(picking ? category.id : undefined);
    onToggleCategory(category.id);
  };

  const { canvasRef, goTo, move, stageRef } = useScene({
    chosen,
    front,
    ids,
    mode,
    onFront: (index, way) => {
      // Not state: the letters of the new name read it as they come in.
      nameRef.current?.style.setProperty("--way", String(way));
      setFrontId(ids[index]);
      setCheered(undefined);
    },
    onSpeed: (speed) => {
      const share = Math.max(-1, Math.min(1, speed / FULL_SPEED));
      nameRef.current?.style.setProperty("--turning", share.toFixed(2));
    },
    onTap: toggle,
    // The classic skin takes over, for the stocks as well (picker.tsx).
    onUnable: markUnable,
  });

  const onArrowKey = useEffectEvent(move);
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        !isOwnKey(event, rootRef.current) ||
        (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
      ) {
        return;
      }
      event.preventDefault();
      onArrowKey(event.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!category) {
    return null;
  }
  const look = lookOf(category.id, mode);
  const on = chosen.has(category.id);

  return (
    <div ref={rootRef} style={dress(look)} className="orbit">
      {/* The bar of a phone's browser joins in. */}
      <meta name="theme-color" content={look.page} />
      <main className="orbit-screen">
        <div
          ref={stageRef}
          data-leave=""
          aria-hidden="true"
          className="@container-size relative [grid-area:stage]"
        >
          <Tickers
            key={category.id}
            symbols={(category.stocks ?? []).map(({ symbol }) => symbol)}
          />
        </div>
        <canvas
          ref={canvasRef}
          data-leave=""
          aria-hidden="true"
          className="orbit-canvas absolute inset-0 size-full cursor-grab touch-pan-y touch-pinch-zoom"
        />
        <div
          data-leave=""
          aria-hidden="true"
          className="@container-size pointer-events-none relative [grid-area:stage]"
        >
          {on && (
            <span
              key={category.id}
              className="orbit-sticker absolute grid aspect-square place-items-center"
            >
              <Stamp mark="tick" />
            </span>
          )}
        </div>
        <Top title={TITLE} onBack={onBack} onFinish={onFinish} />
        <section
          data-leave=""
          aria-label="Category"
          className="@container pointer-events-none relative flex flex-col items-center gap-2 px-4 text-center [grid-area:info] lg:gap-3"
        >
          <div className="flex w-full flex-col items-center gap-1.5 lg:gap-2">
            {/* The name alone is read out: the prices change every minute. */}
            <div aria-live="polite">
              <Name
                ref={nameRef}
                category={category}
                cheer={cheered === category.id}
              />
            </div>
            <p
              key={category.id}
              className="orbit-line max-w-md text-sm text-balance text-muted-foreground tabular-nums lg:max-w-none lg:text-base"
            >
              {lineOf(category, prices)}
            </p>
          </div>
          <div className="pointer-events-auto flex w-full items-center justify-center gap-3 pt-1 pb-2 lg:gap-4">
            <Arrow way={-1} onMove={move} />
            <button
              type="button"
              disabled={category.stocks === null && !on}
              onClick={toggle}
              data-on={on ? "" : undefined}
              className="orbit-pick flex h-14 flex-1 items-center justify-center gap-2 rounded-full px-4 font-heading text-xl font-extrabold whitespace-nowrap outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 disabled:opacity-50 sm:max-w-56"
            >
              <HugeiconsIcon
                key={on ? "on" : "off"}
                icon={on ? Tick02Icon : PlusSignIcon}
                strokeWidth={3}
                className="size-6 shrink-0"
              />
              {on ? "Picked" : "Pick it"}
              <span className="sr-only">: {category.name}</span>
            </button>
            <Arrow way={1} onMove={move} />
          </div>
        </section>
        <Dock
          categories={categories}
          chosen={chosen}
          front={front}
          onGo={goTo}
        />
        <Next flow={flow} />
      </main>
    </div>
  );
};

/**
 * The orbit skin's first step: a carousel in 3D. The categories go round on a wheel, the one in
 * front is large and dresses the page in its colours, and picking it makes a scene.
 */
export const Orbit = (flow: FlowProps) => {
  const { mode } = useAppliedTheme();
  const failed = flow.catalogue.status === "failed";

  useEffect(hostGuest, []);
  // There is no hero to become, and it would stand on what is said about that.
  useEffect(() => {
    if (failed) {
      dismissGuest();
    }
  }, [failed]);

  if (flow.catalogue.status === "ready") {
    return <Carousel flow={flow} mode={mode} />;
  }
  const unready = <Unready flow={flow} title={TITLE} />;
  // The same for as long as this is on the page: it is forgotten when this goes (guest.ts).
  const coming = guestId();
  if (coming === undefined) {
    return unready;
  }
  // Already in the colours that the carousel opens in: the wait is not a third page between.
  const look = lookOf(coming, mode);
  return (
    <div style={dress(look)} className="orbit">
      <meta name="theme-color" content={look.page} />
      {unready}
    </div>
  );
};
