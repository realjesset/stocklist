import {
  Home01Icon,
  News01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { PhoneFrame } from "@/components/phone-frame";
import { isOwnKey } from "@/features/getting-started/orbit/keys";
import { vars } from "@/features/getting-started/orbit/looks";
import { Buoy } from "@/features/watchlist/tide/buoy";
import { settle, sizeOf } from "@/features/watchlist/tide/float";
import { countOf } from "@/features/watchlist/tide/picture";
import { useSceneSize } from "@/features/watchlist/tide/use-scene-size";
import { Water } from "@/features/watchlist/tide/water";
import { weatherOf } from "@/features/watchlist/tide/weather";
import { meanOf, toMove } from "@/lib/stocks/figures";
import { useAppliedTheme } from "@/lib/theme/store";

import { SampleDrawer } from "./sample-drawer";
import { dollars } from "./sample-logo";
import { SampleNews } from "./sample-news";
import { SampleSearch } from "./sample-search";
import { SAMPLES, SPANS, sampleOf } from "./samples";
import type { Span } from "./samples";
import { Sea } from "./sea";
import { useDrag } from "./use-drag";

/** The screen is laid out as wide as this, in rem, and then made to fit the phone. */
const SCREEN = 20;
/** What the bar at the bottom takes, in rem. */
const NAV = 4.75;
/**
 * What is written on the sky at the top, and where, as a share of the phone's height. Each has
 * to be light once the water is over it.
 */
const PARTS = [
  ["clock", 0.04],
  ["words", 0.13],
  ["range", 0.195],
] as const;
const TABS = [
  { icon: Home01Icon, id: "home", label: "Watchlist" },
  { icon: Search01Icon, id: "search", label: "Search" },
  { icon: News01Icon, id: "news", label: "News" },
] as const;
type Tab = (typeof TABS)[number]["id"];
/** What the island has to say when it is tapped, in turn. */
const ALERTS = [
  "You found the island",
  "1 missed call: your broker",
  "Focus: buying the dip",
  "Low battery, high hopes",
  "Portfolio hidden. You're welcome",
];
const ALERT_MS = 2400;
/** The phone is off its place by more than this, in pixels: its scale of heights is wrong. */
const AWAY = 6;

/**
 * Where it is on the page: from its `[data-water]`, in pixels. By offsets, which leave out how the
 * phone is moved about. Inside the screen, `y` and the offsets are not scaled yet.
 */
const placeOf = (element: HTMLElement, scale = 1, y = 0) => {
  const place = { page: element, x: 0, y };
  let part: HTMLElement | null = element;
  while (part) {
    place.page = part;
    if ("water" in part.dataset) {
      break;
    }
    if ("screen" in part.dataset) {
      place.x *= scale;
      place.y *= scale;
    }
    place.x += part.offsetLeft;
    place.y += part.offsetTop;
    part = part.offsetParent instanceof HTMLElement ? part.offsetParent : null;
  }
  return place;
};
const nothing = () => {
  // There is nothing to stop.
};
/** Its prices do not change: whether it is in sight makes no difference. */
const notObserved = () => nothing;

const focusOn = (list: HTMLElement | null | undefined, symbol: string) => {
  list
    ?.querySelector<HTMLElement>(`[data-row="${symbol}"] button`)
    ?.focus({ preventScroll: true });
};

const pictureOf = (span: Span) => {
  const changes = SAMPLES.map((sample) => sample.changes[span]);
  return {
    average: meanOf(changes) ?? 0,
    changes,
    floating: SAMPLES.map((sample) => ({
      change: sample.changes[span],
      symbol: sample.symbol,
    })),
  };
};
/** Made once: the phone lays them out again only for another range or size. */
const PICTURES: Record<Span, ReturnType<typeof pictureOf>> = {
  day: pictureOf("day"),
  month: pictureOf("month"),
  week: pictureOf("week"),
};

const nameOf = (span: Span) =>
  SPANS.find(({ id }) => id === span)?.name ?? "today";

/** The screen: the app's own watchlist, with stocks that are always the same. */
const Screen = ({
  onLine,
  onPoke,
}: {
  /** Where the water is, for the page to go on with it. Another function is told again. */
  onLine: (scene: HTMLElement, line: number) => void;
  onPoke: () => void;
}) => {
  const { mode } = useAppliedTheme();
  const [span, setSpan] = useState<Span>("day");
  const [opened, setOpened] = useState<string>();
  const [tab, setTab] = useState<Tab>("home");
  const rootRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<HTMLElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const { measure, scene } = useSceneSize();
  // The same function every time: another one would have it measured again at every draw.
  const sceneRefs = useCallback(
    (element: HTMLElement | null) => {
      sceneRef.current = element;
      return measure(element);
    },
    [measure]
  );

  const { average, changes, floating } = PICTURES[span];
  const tide = useMemo(
    () => scene && settle(floating, average, scene),
    [average, floating, scene]
  );
  const weather = weatherOf(false, mode);
  const open = sampleOf(opened);

  const line = tide?.line;
  const onPlaced = useEffectEvent(() => {
    if (line !== undefined && sceneRef.current) {
      onLine(sceneRef.current, line);
    }
  });
  useLayoutEffect(() => {
    if (tide && sceneRef.current) {
      onLine(sceneRef.current, tide.line);
    }
  }, [onLine, tide]);
  // The phone can keep its size in a window that has another one, and still be elsewhere in it.
  useEffect(() => {
    const listener = () => {
      onPlaced();
    };
    window.addEventListener("resize", listener);
    return () => {
      window.removeEventListener("resize", listener);
    };
  }, []);

  const close = () => {
    setOpened(undefined);
  };
  const poke = useEffectEvent(onPoke);
  const goBackTo = useEffectEvent((symbol: string) => {
    focusOn(
      rootRef.current?.querySelector<HTMLElement>(`[data-layer="${tab}"]`),
      symbol
    );
  });
  const wasOpen = useRef<string>(undefined);
  useEffect(() => {
    if (opened !== undefined) {
      poke();
    } else if (wasOpen.current !== undefined) {
      // Back to the stock, now that it can be reached again.
      goBackTo(wasOpen.current);
    }
    wasOpen.current = opened;
  }, [opened]);
  // On another control, such as the theme switcher, the key is that one's.
  const onEscape = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === "Escape" && open && isOwnKey(event, rootRef.current)) {
      event.preventDefault();
      close();
    }
  });
  useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      onEscape(event);
    };
    window.addEventListener("keydown", listener);
    return () => {
      window.removeEventListener("keydown", listener);
    };
  }, []);

  const places = tide?.places;
  // How far the stocks can go with the water, when the phone is moved, and still be seen.
  const tops = [...(places?.values() ?? [])].map(({ y }) => y);
  const roomStyle =
    tide && scene
      ? vars({
          "--room-down": `${Math.max(0, scene.height - NAV * scene.rem - Math.max(...tops) - sizeOf(tide.logo).height * scene.rem)}px`,
          "--room-up": `${Math.max(0, Math.min(...tops, tide.sun?.y ?? Infinity))}px`,
        })
      : undefined;
  const onArrow = useCallback(
    (symbol: string, way: -1 | 1) => {
      const byHeight = [...(places ?? [])]
        .toSorted(([, a], [, b]) => a.y - b.y || a.x - b.x)
        .map(([other]) => other);
      focusOn(
        listRef.current,
        byHeight[byHeight.indexOf(symbol) + way] ?? symbol
      );
    },
    [places]
  );

  return (
    <div
      ref={rootRef}
      data-tab={tab}
      style={vars({
        "--tide-ink": weather.ink,
        "--tide-sea": weather.sea,
        "--tide-sky": weather.sky,
        "--tide-sun": weather.sun,
      })}
      className="tide relative h-full overflow-clip"
    >
      <div
        data-layer="home"
        className="tide-main flex h-full flex-col"
        inert={open !== undefined || tab !== "home"}
      >
        <div className="px-4 pt-3 pb-3">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="font-heading text-3xl leading-none font-extrabold tracking-tight">
                {countOf(changes.map(toMove))}
              </p>
              <p className="mt-1.5 leading-tight tabular-nums">
                <span className="font-bold">{toMove(average).text}</span>{" "}
                {nameOf(span)}
              </p>
            </div>
          </div>
          <fieldset className="mt-3 grid grid-cols-3 rounded-full bg-muted p-1">
            <legend className="sr-only">Range</legend>
            {SPANS.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={span === id}
                onClick={() => {
                  setSpan(id);
                  onPoke();
                }}
                className="h-8 rounded-full text-sm font-bold outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50 aria-pressed:bg-primary aria-pressed:text-primary-foreground"
              >
                {label}
              </button>
            ))}
          </fieldset>
        </div>
        <section
          ref={sceneRefs}
          aria-label="Stocks"
          style={roomStyle}
          className="relative min-h-0 flex-1"
        >
          {tide && (
            <div className="tide-scene absolute inset-0">
              <Water
                average={toMove(average).text}
                partial={false}
                tide={tide}
                turn={span}
              />
              <ul ref={listRef}>
                {SAMPLES.map(({ name, price, symbol }, index) => {
                  const place = tide.places.get(symbol);
                  const move = toMove(changes[index] ?? 0);
                  return (
                    place && (
                      <Buoy
                        key={symbol}
                        dir={move.dir}
                        dive={tide.line - place.y}
                        index={index}
                        label={`${name}, ${symbol}, ${move.text}, ${dollars.format(price)}`}
                        logo={tide.logo}
                        observe={notObserved}
                        onArrow={onArrow}
                        onOpen={setOpened}
                        open={symbol === opened}
                        reachable
                        stale={false}
                        symbol={symbol}
                        text={move.text}
                        x={place.x}
                        y={place.y}
                      />
                    )
                  );
                })}
              </ul>
            </div>
          )}
        </section>
      </div>
      {tab !== "home" && (
        <div
          key={tab}
          data-layer={tab}
          inert={open !== undefined}
          className="home-panel absolute inset-0 z-10"
        >
          {tab === "search" ? (
            <SampleSearch onOpen={setOpened} span={span} />
          ) : (
            <SampleNews />
          )}
        </div>
      )}
      <nav
        aria-label="Phone"
        inert={open !== undefined}
        className="absolute bottom-3 left-1/2 z-10 grid w-50 -translate-x-1/2 grid-cols-3 rounded-full bg-[#1b1712] p-1.5 text-[#f6f1e7] shadow-lg"
      >
        {TABS.map(({ icon, id, label }) => (
          <button
            key={id}
            type="button"
            aria-label={label}
            aria-pressed={tab === id}
            onClick={() => {
              setTab(id);
              onPoke();
            }}
            className="grid h-11 place-items-center rounded-full opacity-65 outline-hidden hover:opacity-100 focus-visible:ring-3 focus-visible:ring-[#ffe040] aria-pressed:bg-white/16 aria-pressed:opacity-100"
          >
            <HugeiconsIcon icon={icon} strokeWidth={2} className="size-6" />
          </button>
        ))}
      </nav>
      {open && (
        <>
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            onClick={close}
            className="home-dim absolute inset-0 z-20 cursor-default! bg-black/35"
          />
          <SampleDrawer
            key={open.symbol}
            onClose={close}
            sample={open}
            span={span}
          />
        </>
      )}
    </div>
  );
};

/** A phone with the app on it, or as much of that as there is to try before starting. */
export const TryPhone = ({
  className,
  onNudge,
  onWater,
}: {
  className?: string;
  /** A stock or a range was pressed. */
  onNudge: () => void;
  /** Its waterline, in pixels from the top of `[data-water]`. */
  onWater: (y: number) => void;
}) => {
  const phoneRef = useRef<HTMLDivElement>(null);
  const [touched, setTouched] = useState(false);
  /** How often the island was tapped, and whether it still shows what it said. */
  const [alert, setAlert] = useState({ count: 0, on: false });
  const lensRef = useRef<HTMLDivElement>(null);
  /** From the top of the phone's screen, where it belongs, down to the water. */
  const depth = useRef(Infinity);
  const grip = useDrag(phoneRef, {
    onMove: (y) => {
      const phone = phoneRef.current;
      if (phone) {
        phone.toggleAttribute("data-away", Math.abs(y) > AWAY);
        phone.dataset.under = PARTS.filter(
          ([, at]) => depth.current - y < phone.offsetHeight * at
        )
          .map(([part]) => part)
          .join(" ");
      }
    },
    onTap: () => {
      setAlert(({ count }) => ({ count: count + 1, on: true }));
    },
  });
  const { measure, scene: room } = useSceneSize();
  const scale = room ? room.width / (SCREEN * room.rem) : 1;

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

  // The waves in the phone go on from those beside it, even if it came later.
  useEffect(() => {
    const [here, there] = [
      lensRef.current,
      lensRef.current?.closest("[data-water]"),
    ].map((root) =>
      root?.querySelector(".home-sea > svg")?.getAnimations().at(0)
    );
    if (here && there) {
      here.currentTime = there.currentTime;
    }
  }, []);

  // Another one for another scale: the screen has the water placed again then, which a window
  // that only got shorter would not see to.
  const onLine = useCallback(
    (scene: HTMLElement, line: number) => {
      const { y } = placeOf(scene, scale, line);
      onWater(y);
      const lens = lensRef.current;
      if (lens) {
        const at = placeOf(lens);
        depth.current = y - at.y;
        const { style } = lens;
        style.setProperty("--lens-x", `${at.x}px`);
        style.setProperty("--lens-y", `${at.y}px`);
        style.setProperty("--lens-w", `${at.page.offsetWidth}px`);
        style.setProperty("--lens-h", `${at.page.offsetHeight}px`);
      }
    },
    [onWater, scale]
  );

  return (
    <div
      ref={phoneRef}
      data-exit="phone"
      className={cn("home-held relative", className)}
    >
      <div className="home-phone h-full">
        <div className="relative h-full">
          <PhoneFrame
            label="StockSlop on a phone, to try out"
            className="h-full"
            backdrop={
              <div ref={lensRef} className="home-lens">
                <div>
                  <Sea />
                </div>
              </div>
            }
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
                    width: `${SCREEN}rem`,
                  })}
                  className="relative origin-top-left"
                >
                  <Screen
                    onLine={onLine}
                    onPoke={() => {
                      setTouched(true);
                      onNudge();
                    }}
                  />
                </div>
              )}
            </div>
          </PhoneFrame>
          {/* All of the top of the phone, down to where the app begins. */}
          <button
            type="button"
            aria-label="Move the phone, with the arrow keys too"
            {...grip}
            className="home-grip absolute inset-x-0 top-0 h-[8%] outline-hidden"
          />
          <output>
            {alert.on && (
              <span
                key={alert.count}
                // As small as the screen is shown: in a short window it would not fit in one line.
                style={{ fontSize: `${0.875 * scale}rem` }}
                className="home-island absolute top-[1.9%] left-1/2 grid h-[6%] w-[84%] place-items-center rounded-full bg-device px-3 leading-none font-bold whitespace-nowrap text-white"
              >
                {ALERTS[(alert.count - 1) % ALERTS.length]}
              </span>
            )}
          </output>
        </div>
        {!touched && (
          <span
            aria-hidden="true"
            className="home-poke pointer-events-none absolute -top-4 -left-16 rounded-full bg-[#ffe040] px-4 py-2 font-heading text-lg font-extrabold text-[#1b1712]"
          >
            Poke a stock
          </span>
        )}
      </div>
    </div>
  );
};
