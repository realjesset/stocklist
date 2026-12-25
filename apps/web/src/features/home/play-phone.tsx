import "./play-phone.css";
import { cn } from "cn";
import { useEffect, useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";

import { PhoneFrame } from "@/components/phone-frame";
import { vars } from "@/features/getting-started/orbit/looks";
import type { Scene } from "@/features/watchlist/tide/float";

import { useDrag } from "./use-drag";

/** What the island has to say when it is tapped, in turn. */
const ALERTS = [
  "You found the island",
  "1 missed call: your broker",
  "Focus: buying the dip",
  "Low battery, high hopes",
  "Portfolio hidden. You're welcome",
];
const ALERT_MS = 2400;
/** The screen of the frame at its largest is about this wide, in rem. */
const FULL_SIZE = 20;

/** How much smaller a screen that is laid out `width` rem wide is shown, to fit in `room`. */
export const fitOf = (room: Scene | undefined, width: number) =>
  room ? room.width / (width * room.rem) : 1;

/**
 * A phone to try out: it is moved about by its top, and its island says something when that is
 * tapped. The screen in it is laid out as on a real phone, and then made to fit.
 */
export const PlayPhone = ({
  backdrop,
  bodyClassName,
  children,
  className,
  hint,
  measure,
  onMove,
  room,
  width,
  ...rest
}: Omit<ComponentProps<"div">, "ref"> & {
  backdrop?: ReactNode;
  /** Goes on what is inside the part that is moved about. */
  bodyClassName?: string;
  /** Beside the phone, and moved with it. */
  hint?: ReactNode;
  /** From `useSceneSize`, as `room` is. */
  measure: (element: HTMLElement | null) => () => void;
  /** How far down it was moved, in pixels. */
  onMove?: (phone: HTMLElement, y: number) => void;
  room: Scene | undefined;
  /** Of the screen, in rem. */
  width: number;
}) => {
  const phoneRef = useRef<HTMLDivElement>(null);
  /** How often the island was tapped, and whether it still shows what it said. */
  const [alert, setAlert] = useState({ count: 0, on: false });
  const grip = useDrag(phoneRef, {
    onMove: (y) => {
      if (phoneRef.current) {
        onMove?.(phoneRef.current, y);
      }
    },
    onTap: () => {
      setAlert(({ count }) => ({ count: count + 1, on: true }));
    },
  });
  const scale = fitOf(room, width);

  useEffect(() => {
    const timer = alert.on
      ? window.setTimeout(() => {
          setAlert(({ count }) => ({ count, on: false }));
        }, ALERT_MS)
      : undefined;
    return () => {
      window.clearTimeout(timer);
    };
  }, [alert]);

  return (
    <div
      {...rest}
      ref={phoneRef}
      className={cn("phone-held relative", className)}
    >
      <div className={cn("h-full", bodyClassName)}>
        <div className="relative h-full">
          <PhoneFrame
            label="StockSlop on a phone, to try out"
            className="h-full"
            backdrop={backdrop}
          >
            <div
              ref={measure}
              className="absolute inset-x-0 top-0 -bottom-3 overflow-clip"
            >
              {room && (
                <div
                  data-screen=""
                  style={vars({
                    "--fit": scale,
                    height: `${room.height / scale}px`,
                    transform: `scale(${scale})`,
                    width: `${width}rem`,
                  })}
                  className="relative origin-top-left"
                >
                  {children}
                </div>
              )}
            </div>
          </PhoneFrame>
          {/* All of the top of the phone, down to where the app begins. */}
          <button
            type="button"
            aria-label="Move the phone, with the arrow keys too"
            {...grip}
            className="phone-grip absolute inset-x-0 top-0 h-[8%] outline-hidden"
          />
          <output>
            {alert.on && (
              <span
                key={alert.count}
                // As small as the frame is shown: in a short window it would not fit in one line.
                style={{ fontSize: `${0.875 * fitOf(room, FULL_SIZE)}rem` }}
                className="phone-island absolute top-[1.9%] left-1/2 grid h-[6%] w-[84%] place-items-center rounded-full bg-device px-3 leading-none font-bold whitespace-nowrap text-white"
              >
                {ALERTS[(alert.count - 1) % ALERTS.length]}
              </span>
            )}
          </output>
        </div>
        {hint}
      </div>
    </div>
  );
};
