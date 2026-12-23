import "./orbit.css";
import {
  ArrowLeft01Icon,
  ArrowRight01Icon,
  PlusSignIcon,
  Tick02Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import {
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
} from "react";
import type { CSSProperties } from "react";

import { Button } from "@/components/ui/button";
import type { Category } from "@/lib/api/queries";
import { useAppliedTheme } from "@/lib/theme/store";
import type { Mode } from "@/lib/theme/store";
import { getWatchlist } from "@/lib/watchlist/store";

import { Classic } from "../classic";
import { Credits } from "../credits";
import { CatalogueFailed } from "../failed";
import type { FlowProps } from "../flow";
import { performanceOf, previewOf } from "../model";
import { lookOf } from "./looks";
import type { OrbitScene } from "./scene";

/** The custom properties that orbit.css reads, as a style. */
const vars = (
  properties: CSSProperties & Record<`--${string}`, number | string>
): CSSProperties => properties;

/** Not a static import: three is large, and the classic skin has no use for it. */
const loadScene = async () => await import("./scene");

const FLOWER =
  "M12 1.5a3.4 3.4 0 0 1 5.3 2.2 3.4 3.4 0 0 1 3 5 3.4 3.4 0 0 1 0 6.6 3.4 3.4 0 0 1-3 5 3.4 3.4 0 0 1-5.3 2.2 3.4 3.4 0 0 1-5.3-2.2 3.4 3.4 0 0 1-3-5 3.4 3.4 0 0 1 0-6.6 3.4 3.4 0 0 1 3-5A3.4 3.4 0 0 1 12 1.5z";
const quiet = "h-11 px-3 text-base hover:bg-muted";
/** Picks that Next shows a dot for. */
const COLLECTED = 5;
/** Categories per second at which the letters are squeezed the most. */
const FULL_SPEED = 7;

/** Its tickers in two lines that run past each other. Each is there twice, to have no end. */
const Tickers = ({ category }: { category: Category }) => {
  const symbols = (category.stocks ?? []).map(({ symbol }) => symbol);
  const half = Math.ceil(symbols.length / 2);
  return (
    <div className="orbit-tickers absolute inset-0 flex flex-col justify-center overflow-hidden font-heading leading-[0.95] font-extrabold tracking-tight whitespace-pre">
      {[symbols.slice(0, half), symbols.slice(half)].map((line) => {
        const text = `${line.join("  ")}  `.repeat(2);
        return (
          <span key={line[0] ?? ""}>
            {text}
            {text}
          </span>
        );
      })}
    </div>
  );
};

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
}: {
  category: Category;
  cheer: boolean;
}) => (
  <h2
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

const Dock = ({
  categories,
  chosen,
  front,
  onGo,
}: {
  categories: readonly Category[];
  chosen: ReadonlySet<string>;
  front: number;
  onGo: (index: number) => void;
}) => (
  <nav aria-label="All categories" className="relative [grid-area:dock]">
    <ul className="flex justify-center px-2">
      {categories.map(({ id, name }, index) => (
        <li key={id} className="w-8 min-w-0 shrink">
          <button
            type="button"
            aria-current={index === front ? "true" : undefined}
            onClick={() => {
              onGo(index);
            }}
            className="grid h-11 w-full place-items-center rounded-full outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
          >
            <span
              data-on={chosen.has(id) ? "" : undefined}
              className="orbit-dot"
            />
            <span className="sr-only">
              {name}
              {chosen.has(id) && ", picked"}
            </span>
          </button>
        </li>
      ))}
    </ul>
  </nav>
);

/** The way on, with a dot in the colour of each pick. */
const Next = ({ flow: { chosen, onNext, sections } }: { flow: FlowProps }) => {
  const statusId = useId();
  const names = sections.map(({ category }) => category.name);

  return (
    <div className="relative flex items-center px-4 pt-1 pb-4 [grid-area:bar] lg:justify-end lg:pr-10 lg:pb-5">
      <output id={statusId} className="sr-only">
        {names.length === 0
          ? "Nothing picked."
          : `${names.length} picked: ${names.join(", ")}`}
      </output>
      <Button
        size="lg"
        aria-disabled={chosen.size === 0}
        aria-describedby={statusId}
        onClick={onNext}
        className="h-13 rounded-full bg-(--orbit-ink) px-6 text-(--orbit-page) hover:bg-(--orbit-ink) aria-disabled:cursor-not-allowed aria-disabled:opacity-50 max-lg:mr-27 max-lg:flex-1 lg:mr-24 lg:min-w-44"
      >
        {chosen.size > 0 && (
          <span aria-hidden="true" className="flex -space-x-1.5">
            {sections.slice(-COLLECTED).map(({ category: { id } }) => (
              <span
                key={id}
                style={{ backgroundColor: lookOf(id, "light").page }}
                className="orbit-collected size-5 rounded-full border-2 border-(--orbit-page)"
              />
            ))}
          </span>
        )}
        Next
        <HugeiconsIcon
          icon={ArrowRight01Icon}
          strokeWidth={2.5}
          data-icon="inline-end"
        />
      </Button>
    </div>
  );
};

const Arrow = ({
  onMove,
  way,
}: {
  onMove: (way: -1 | 1) => void;
  way: -1 | 1;
}) => (
  <button
    type="button"
    aria-label={way === 1 ? "Next category" : "Previous category"}
    onClick={() => {
      onMove(way);
    }}
    style={vars({ "--way": way })}
    className="orbit-arrow grid size-14 shrink-0 place-items-center rounded-full outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50"
  >
    <HugeiconsIcon
      icon={way === 1 ? ArrowRight01Icon : ArrowLeft01Icon}
      strokeWidth={2.5}
      className="size-6"
    />
  </button>
);

/** The carousel, once there are categories. */
const Carousel = ({
  flow,
  mode,
  onUnable,
}: {
  flow: FlowProps;
  mode: Mode;
  /** The browser cannot draw it. */
  onUnable: () => void;
}) => {
  const {
    catalogue: { categories, prices },
    chosen,
    onBack,
    onFinish,
    onToggleCategory,
  } = flow;
  // Back from the stocks, it is where the last pick was made.
  const [front, setFront] = useState(() =>
    Math.max(
      0,
      categories.findIndex(({ id }) => id === getWatchlist().categories.at(-1))
    )
  );
  /** The category that was picked a moment ago, for as long as it stays in front. */
  const [cheered, setCheered] = useState<string>();
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<OrbitScene>(null);

  const names = categories.map(({ id }) => id).join(",");
  const ids = useMemo(() => names.split(","), [names]);
  const category = categories[front] ?? categories[0];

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
  const move = (way: -1 | 1) => {
    sceneRef.current?.move(way);
  };

  const onTap = useEffectEvent(toggle);
  const onFront = useEffectEvent((index: number, way: number) => {
    // Not state: the letters of the new name read it as they come in.
    rootRef.current?.style.setProperty("--way", String(way));
    setFront(index);
    setCheered(undefined);
  });
  const onSpeed = useEffectEvent((speed: number) => {
    const share = Math.max(-1, Math.min(1, speed / FULL_SPEED));
    rootRef.current?.style.setProperty("--turning", share.toFixed(2));
  });
  const onFailed = useEffectEvent(onUnable);
  const latest = useEffectEvent(() => ({ chosen, front, mode }));

  useEffect(() => {
    let left = false;
    const start = async () => {
      try {
        const { createOrbit } = await loadScene();
        if (left || !canvasRef.current || !stageRef.current) {
          return;
        }
        const now = latest();
        sceneRef.current = createOrbit({
          canvas: canvasRef.current,
          ids,
          mode: now.mode,
          onFront: (index, way) => {
            onFront(index, way);
          },
          onSpeed: (speed) => {
            onSpeed(speed);
          },
          onTap: () => {
            onTap();
          },
          picked: now.chosen,
          stage: stageRef.current,
          start: now.front,
          still: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
        });
      } catch {
        // No WebGL, or its code could not be fetched.
        onFailed();
      }
    };
    void start();
    return () => {
      left = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [ids]);

  useEffect(() => {
    sceneRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    sceneRef.current?.setPicked(chosen);
  }, [chosen]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (
        event.defaultPrevented ||
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (event.key !== "ArrowLeft" && event.key !== "ArrowRight")
      ) {
        return;
      }
      event.preventDefault();
      sceneRef.current?.move(event.key === "ArrowLeft" ? -1 : 1);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("keydown", onKey);
    };
  }, []);

  if (!category) {
    return null;
  }
  const { ink, onPop, page, pop } = lookOf(category.id, mode);
  const on = chosen.has(category.id);

  return (
    <div
      ref={rootRef}
      style={vars({
        "--orbit-ink": ink,
        "--orbit-on-pop": onPop,
        "--orbit-page": page,
        "--orbit-pop": pop,
      })}
      className="orbit"
    >
      {/* The bar of a phone's browser joins in. */}
      <meta name="theme-color" content={page} />
      <main className="orbit-screen">
        <div
          ref={stageRef}
          data-leave=""
          aria-hidden="true"
          className="@container-size relative [grid-area:stage]"
        >
          <Tickers key={category.id} category={category} />
        </div>
        <canvas
          ref={canvasRef}
          data-leave=""
          aria-hidden="true"
          className="orbit-canvas absolute inset-0 size-full cursor-grab touch-pan-y"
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
              <svg viewBox="0 0 24 24" className="absolute inset-0">
                <path d={FLOWER} />
              </svg>
              <HugeiconsIcon
                icon={Tick02Icon}
                strokeWidth={3.5}
                className="relative size-1/2 -rotate-12"
              />
            </span>
          )}
        </div>
        <Top onBack={onBack} onFinish={onFinish} />
        <section
          data-leave=""
          aria-label="Category"
          className="@container pointer-events-none relative flex flex-col items-center gap-2 px-4 text-center [grid-area:info] lg:gap-3"
        >
          <div
            aria-live="polite"
            className="flex w-full flex-col items-center gap-1.5 lg:gap-2"
          >
            <Name category={category} cheer={cheered === category.id} />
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
              className="orbit-pick flex h-14 min-w-0 flex-1 items-center justify-center gap-2 rounded-full px-6 font-heading text-xl font-extrabold outline-hidden focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-offset-2 disabled:opacity-50 sm:max-w-56"
            >
              <HugeiconsIcon
                key={on ? "on" : "off"}
                icon={on ? Tick02Icon : PlusSignIcon}
                strokeWidth={3}
                className="size-6"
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
          onGo={(index) => {
            sceneRef.current?.goTo(index);
          }}
        />
        <Next flow={flow} />
      </main>
      {/* Below the picture on a small window, and in its corner on a large one. */}
      <Credits
        categories={categories}
        className="px-4 pt-2 pb-24 lg:absolute lg:bottom-5 lg:left-20 lg:max-w-80 lg:p-0"
      />
    </div>
  );
};

/** The way back and past all of it, and the question between them. */
const Top = ({ onBack, onFinish }: Pick<FlowProps, "onBack" | "onFinish">) => (
  <>
    <div className="pointer-events-none relative flex items-center justify-between px-2 pt-1 [grid-area:nav] *:pointer-events-auto lg:px-8 lg:pt-4">
      <Button variant="ghost" className={quiet} onClick={onBack}>
        <HugeiconsIcon
          icon={ArrowLeft01Icon}
          strokeWidth={2.5}
          data-icon="inline-start"
        />
        Back
      </Button>
      <Button variant="ghost" className={quiet} onClick={onFinish}>
        Skip
      </Button>
    </div>
    <h1
      tabIndex={-1}
      className="pointer-events-none relative self-center px-4 text-center font-heading text-2xl leading-tight font-bold tracking-tight text-balance outline-hidden [grid-area:title] lg:pt-4 lg:text-3xl lg:[grid-area:nav]"
    >
      What are you interested in?
    </h1>
  </>
);

/**
 * The orbit skin's first step: a carousel in 3D. The categories go round on a wheel, the one in
 * front is large and dresses the page in its colours, and picking it makes a scene.
 */
export const Orbit = (flow: FlowProps) => {
  const { mode } = useAppliedTheme();
  const [unable, setUnable] = useState(false);
  const { catalogue, onBack, onFinish } = flow;
  const { onRetry } = catalogue;

  if (unable) {
    return <Classic {...flow} />;
  }
  if (catalogue.status === "ready") {
    return (
      <Carousel
        flow={flow}
        mode={mode}
        onUnable={() => {
          setUnable(true);
        }}
      />
    );
  }
  return (
    <main className="orbit-screen">
      <Top onBack={onBack} onFinish={onFinish} />
      <div className="grid place-items-center px-6 [grid-area:stage]">
        {catalogue.status === "failed" ? (
          <CatalogueFailed onRetry={onRetry} />
        ) : (
          <output className="animate-in delay-300 duration-300 fill-mode-backwards fade-in">
            <svg
              viewBox="0 0 24 24"
              aria-hidden="true"
              className="size-32 animate-spin fill-border [animation-duration:3s] motion-reduce:animate-none"
            >
              <path d={FLOWER} />
            </svg>
            <span className="sr-only">Loading</span>
          </output>
        )}
      </div>
    </main>
  );
};
