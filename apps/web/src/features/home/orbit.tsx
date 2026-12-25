import "@/features/watchlist/tide/tide.css";
import "./home.css";
import { ArrowRight01Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useQueryClient } from "@tanstack/react-query";
import { Link, useRouter } from "@tanstack/react-router";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";

import { useUnable } from "@/features/getting-started/orbit/drawable";
import {
  bringGuest,
  expectGuest,
  forgetGuest,
} from "@/features/getting-started/orbit/guest";
import { warmScene } from "@/features/getting-started/orbit/load-scene";
import { lookOf, vars } from "@/features/getting-started/orbit/looks";
import { categoriesQuery } from "@/lib/api/queries";
import type { Category } from "@/lib/api/queries";
import { getTier, showTier } from "@/lib/effects/quality";
import { isCalm } from "@/lib/motion";
import { FLOWER } from "@/lib/theme/flower";
import { useAppliedTheme } from "@/lib/theme/store";
import { useWide } from "@/lib/wide";

import { leaveHome } from "./leave";
import type { Exit } from "./leave";
import { OrbitPhone } from "./orbit-phone";
import { Sea } from "./sea";
import { useBuddy } from "./use-buddy";

const NAME = "StockSlop";
const NEXT = {
  params: { step: "categories" },
  to: "/getting-started/$step",
} as const;
/** The robot's category: from here the carousel opens on it, and the page ends in its colour. */
const FIRST = "ai";
/** The longest that the next page is waited for, in milliseconds. It can load by itself too. */
const PATIENCE = 2500;

const wait = async (ms: number) => {
  // oxlint-disable-next-line promise/avoid-new
  await new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
};

const isPlain = ({ altKey, button, ctrlKey, metaKey, shiftKey }: MouseEvent) =>
  button === 0 && !altKey && !ctrlKey && !metaKey && !shiftKey;

/**
 * The first page in the orbit skin: the app's name afloat on the water that its watchlist is
 * drawn with. The phone shows that watchlist, and its waterline goes on across the page.
 */
export const OrbitHome = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mode } = useAppliedTheme();
  const wide = useWide();
  const unable = useUnable(true);
  const rootRef = useRef<HTMLDivElement>(null);
  const [water, setWater] = useState<number>();
  /** How the robot left, once the page is on its way to the next. */
  const [exit, setExit] = useState<Exit>();
  // One that has launched is the next page's, and this one gets no other.
  const { buddyRef, hostRef } = useBuddy(!unable && exit !== "launch");

  // Before the first paint: the stylesheet goes by the tier.
  useLayoutEffect(showTier, []);
  // Gone to the other skin, or anywhere but the carousel: nothing comes along.
  useEffect(
    () => () => {
      if (
        router.state.location.pathname !== router.buildLocation(NEXT).pathname
      ) {
        forgetGuest();
      }
    },
    [router]
  );

  /** It goes along to the carousel as well. Where it cannot, it goes under. */
  const sendOff = (known: readonly Category[] | undefined) => {
    const guest =
      getTier() !== "low" && (known?.some(({ id }) => id === FIRST) ?? true)
        ? buddyRef.current?.launch()
        : undefined;
    if (guest) {
      bringGuest(guest);
      return "launch";
    }
    buddyRef.current?.dive();
    return "dive";
  };

  const go = async (root: HTMLElement, way: Exit) => {
    const ready = Promise.allSettled([
      router.preloadRoute(NEXT),
      queryClient.query(categoriesQuery),
      warmScene(),
    ]);
    await leaveHome(root, way);
    await Promise.race([ready, wait(PATIENCE)]);
    // Not from a page that has gone in the meantime, elsewhere or to the other skin.
    if (root.isConnected) {
      await router.navigate(NEXT);
    }
  };

  const onStart = (event: MouseEvent) => {
    const root = rootRef.current;
    // The classic skin follows where the carousel cannot be drawn, and has other colours.
    if (!root || !isPlain(event) || unable) {
      return;
    }
    // Whatever becomes of the robot and of the way there.
    expectGuest(FIRST);
    // Nothing is to move: the link leads there by itself.
    if (isCalm()) {
      return;
    }
    event.preventDefault();
    const way = sendOff(queryClient.getQueryData(categoriesQuery.queryKey));
    setExit(way);
    void go(root, way);
  };

  return (
    <div
      ref={rootRef}
      data-scale-with-window=""
      data-water=""
      // On its way out nothing on it is pressed any more, under the cover or before that.
      inert={exit !== undefined}
      style={vars({
        "--next": lookOf(FIRST, mode).page,
        ...(wide && water !== undefined ? { "--water": `${water}px` } : {}),
      })}
      className="home"
    >
      <div ref={hostRef} />
      <Sea />
      <span data-exit="spot" aria-hidden="true" className="home-spot" />
      <main className="home-screen">
        <h1 className="home-name font-heading font-extrabold tracking-tight">
          <span className="sr-only">{NAME}</span>
          <span aria-hidden="true">
            {Array.from(NAME, (letter, index) => (
              <span
                key={index}
                data-exit="letter"
                style={vars({ "--at": index })}
                className="home-letter"
              >
                <span>
                  <span>{letter}</span>
                </span>
              </span>
            ))}
          </span>
        </h1>
        <div data-exit="words" className="home-words">
          <p className="text-lg text-balance lg:text-xl">
            Build a watchlist and follow the markets you care about.
          </p>
          <Link
            {...NEXT}
            // The switcher's tutorial scrolls the page to keep its note off it.
            data-keep-clear=""
            // Not on intent: a tap gives no warning, and would wait for the next page's code.
            preload="viewport"
            onClick={onStart}
            className="home-start flex h-15 items-center justify-center gap-2 rounded-full px-7 font-heading text-xl font-extrabold whitespace-nowrap"
          >
            Get started
            <HugeiconsIcon
              icon={ArrowRight01Icon}
              strokeWidth={3}
              className="size-6"
            />
          </Link>
        </div>
        {wide && (
          <OrbitPhone
            className="home-place h-[min(44rem,calc(100svh-10rem))] min-[82rem]:h-[min(44rem,calc(100svh-6rem))]"
            onNudge={() => {
              buddyRef.current?.nudge();
            }}
            onWater={setWater}
          />
        )}
      </main>
      <div aria-hidden="true" className="pointer-events-none">
        <svg viewBox="0 0 24 24" data-exit="flood" className="home-flood">
          <path d={FLOWER} />
        </svg>
        <div data-exit="cover" className="home-cover">
          <svg viewBox="0 0 24 24" data-exit="wait">
            <path d={FLOWER} />
          </svg>
        </div>
      </div>
    </div>
  );
};
