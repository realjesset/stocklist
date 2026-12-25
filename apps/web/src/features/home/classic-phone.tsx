import { useState } from "react";

import { useSceneSize } from "@/features/watchlist/tide/use-scene-size";

import { ClassicScreen } from "./classic-screen";
import { PlayPhone } from "./play-phone";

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
      <ClassicScreen
        onPoke={() => {
          setTouched(true);
        }}
      />
    </PlayPhone>
  );
};
