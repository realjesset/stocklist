import { Moon02Icon, Sun03Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { cn } from "cn";
import { useEffect, useId, useRef } from "react";
import type { MouseEvent } from "react";

import { getThemeState, otherMode, useSelectedTheme } from "@/lib/theme/store";
import type { Mode, Skin } from "@/lib/theme/store";
import { changeTheme, warmTransitions } from "@/lib/theme/transition";
import {
  offerSwitcherTutorial,
  stopSwitcherTutorial,
  switcherTutorialButtons,
} from "@/lib/theme/tutorial";

// Both skins' typefaces, fetched once the switcher is on screen: a skin that is one tap away
// should not show its fallback font first.
const SKIN_FONTS = [
  '1em "Outfit Variable"',
  '1em "Bricolage Grotesque Variable"',
];

// A fat, scalloped sun and a moon with its planet, for the orbit side.
const ORBIT_SUN =
  "M12 1.5a3.4 3.4 0 0 1 5.3 2.2 3.4 3.4 0 0 1 3 5 3.4 3.4 0 0 1 0 6.6 3.4 3.4 0 0 1-3 5 3.4 3.4 0 0 1-5.3 2.2 3.4 3.4 0 0 1-5.3-2.2 3.4 3.4 0 0 1-3-5 3.4 3.4 0 0 1 0-6.6 3.4 3.4 0 0 1 3-5A3.4 3.4 0 0 1 12 1.5z";
const ORBIT_MOON =
  "M10.5 3.2a9 9 0 1 0 10.3 10.3 7.4 7.4 0 0 1-10.3-10.3zM18.5 3a2.75 2.75 0 1 1 0 5.5 2.75 2.75 0 0 1 0-5.5z";

const SKIN_LABELS: Record<Skin, string> = {
  classic: "Classic",
  orbit: "Orbit",
};

const OrbitIcon = ({
  className,
  path,
}: {
  className: string;
  path: string;
}) => (
  <svg viewBox="0 0 24 24" fill="currentColor" className={className}>
    <path d={path} />
  </svg>
);

/** Sun and moon stacked in one cell; the one for the other mode is spun down to nothing. */
const ModeIcon = ({ mode, skin }: { mode: Mode; skin: Skin }) => {
  const layer =
    "col-start-1 row-start-1 size-5 transition-[scale,rotate,opacity] duration-300 motion-reduce:transition-none";
  const sun = cn(layer, mode === "dark" && "scale-0 -rotate-90 opacity-0");
  const moon = cn(layer, mode === "light" && "scale-0 rotate-90 opacity-0");

  return (
    <span aria-hidden="true" className="grid place-items-center">
      {skin === "classic" ? (
        <>
          <HugeiconsIcon icon={Sun03Icon} strokeWidth={2} className={sun} />
          <HugeiconsIcon icon={Moon02Icon} strokeWidth={2} className={moon} />
        </>
      ) : (
        <>
          <OrbitIcon path={ORBIT_SUN} className={sun} />
          <OrbitIcon path={ORBIT_MOON} className={moon} />
        </>
      )}
    </span>
  );
};

/** The tap handler for one side of the switcher. The change starts from the tapped button. */
const pick = (skin: Skin) => (event: MouseEvent<HTMLButtonElement>) => {
  const box = event.currentTarget.getBoundingClientRect();
  // Read at the tap, not from the last render: two taps can land before React draws again.
  const { selected } = getThemeState();
  changeTheme(
    {
      mode: skin === selected.skin ? otherMode(selected.mode) : selected.mode,
      skin,
    },
    { x: box.left + box.width / 2, y: box.top + box.height / 2 }
  );
  // Someone new to the switcher is shown what tapping the same side again does.
  offerSwitcherTutorial();
};

/**
 * Floating theme control. Each side is a skin: tapping the other side switches to it and
 * keeps light or dark as it is; tapping the side that is already on flips light and dark.
 */
const ThemeSwitcher = () => {
  const selected = useSelectedTheme();
  const hintId = useId();
  const groupRef = useRef<HTMLFieldSetElement>(null);

  useEffect(() => {
    for (const font of SKIN_FONTS) {
      document.fonts.load(font).catch(() => {
        // The font could not be fetched: its fallback shows, as it would have anyway.
      });
    }
    warmTransitions();
    return stopSwitcherTutorial;
  }, []);

  // While a theme change plays, the browser shows pictures of the page and every tap lands on
  // <html>, not on what is drawn under the finger. Taps over the switcher are handed to its
  // buttons, and taps over its tutorial's note to the note's, so a tap in the middle of a
  // change still counts. (`pointer-events: none` on
  // `::view-transition` does not let taps through: tried, and they still land on <html>.)
  // So is a press that began during a change and was let go just after it: its tap lands
  // on <html> too, which is why this does not ask whether a change is still playing.
  useEffect(() => {
    const root = document.documentElement;
    const controller = new AbortController();
    root.addEventListener(
      "click",
      (event) => {
        if (event.target !== root) {
          return;
        }
        // The note first: it is drawn over everything else.
        const buttons = [
          ...switcherTutorialButtons(),
          ...(groupRef.current?.querySelectorAll("button") ?? []),
        ];
        const tapped = buttons.find((button) => {
          const box = button.getBoundingClientRect();
          return (
            event.clientX >= box.left &&
            event.clientX <= box.right &&
            event.clientY >= box.top &&
            event.clientY <= box.bottom
          );
        });
        tapped?.click();
      },
      { signal: controller.signal }
    );
    return () => {
      controller.abort();
    };
  }, []);

  return (
    <fieldset
      ref={groupRef}
      data-theme-switcher=""
      className="fixed right-[calc(1rem+env(safe-area-inset-right))] bottom-[calc(1rem+env(safe-area-inset-bottom))] z-50 grid grid-cols-2 rounded-full bg-card p-1 shadow-lg ring-1 ring-foreground/10"
    >
      <legend className="sr-only">Theme</legend>
      {/* Read out when it changes: the buttons' names and pressed states can stay the same. */}
      <output className="sr-only">
        {SKIN_LABELS[selected.skin]} theme, {selected.mode}
      </output>
      <span id={hintId} hidden>
        Press again to switch to {otherMode(selected.mode)}.
      </span>
      <span
        aria-hidden="true"
        data-side={selected.skin === "orbit" ? "end" : "start"}
        className="theme-thumb absolute inset-y-1 rounded-full bg-primary forced-colors:bg-[Highlight]"
      />
      {(["classic", "orbit"] as const).map((skin) => {
        const on = skin === selected.skin;
        return (
          <button
            key={skin}
            type="button"
            aria-pressed={on}
            aria-label={`${SKIN_LABELS[skin]} theme`}
            aria-describedby={on ? hintId : undefined}
            onClick={pick(skin)}
            className="relative grid size-11 place-items-center rounded-full text-muted-foreground outline-hidden transition-colors duration-200 hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 active:scale-90 aria-pressed:text-primary-foreground motion-reduce:transition-none forced-colors:aria-pressed:text-[HighlightText]"
          >
            <ModeIcon mode={selected.mode} skin={skin} />
          </button>
        );
      })}
    </fieldset>
  );
};

export { ThemeSwitcher };
