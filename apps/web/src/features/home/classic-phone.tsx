import { Suspense, lazy, useState } from "react";
import type { ComponentType } from "react";

import { useSceneSize } from "@/features/watchlist/tide/use-scene-size";

import { PlayPhone } from "./play-phone";

const Blank = () => null;

/**
 * By itself: a small window has no phone on this page, and does not load what is on it. The page
 * is there to get started from, so without it the phone is blank and the rest goes on.
 */
const ClassicScreen = lazy(
  async (): Promise<{ default: ComponentType<{ onPoke: () => void }> }> => {
    try {
      const { ClassicScreen: Screen } = await import("./classic-screen");
      return { default: Screen };
    } catch {
      return { default: Blank };
    }
  }
);

/** The screen is laid out as wide as this, in rem, and then made to fit the phone. */
const SCREEN = 22;

/** A phone with the app on it, or as much of that as there is to try before starting. */
export const ClassicPhone = ({ className }: { className?: string }) => {
  const [touched, setTouched] = useState(false);
  const { measure, scene: room } = useSceneSize();

  return (
    <PlayPhone
      className={className}
      measure={measure}
      room={room}
      width={SCREEN}
      hint={
        !touched && (
          <span
            aria-hidden="true"
            className="phone-hint pointer-events-none absolute top-[22%] right-full mr-5 rounded-full bg-primary px-4 py-2 text-sm font-medium whitespace-nowrap text-primary-foreground shadow-lg"
          >
            Go on, tap a stock
          </span>
        )
      }
    >
      <Suspense>
        <ClassicScreen
          onPoke={() => {
            setTouched(true);
          }}
        />
      </Suspense>
    </PlayPhone>
  );
};
