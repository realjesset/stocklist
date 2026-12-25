import {
  Home01Icon,
  News01Icon,
  Search01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { Link, useLocation } from "@tanstack/react-router";
import type { MouseEvent } from "react";

import { focusSearchField } from "@/features/search/field";

const onSearch = ({ altKey, ctrlKey, metaKey, shiftKey }: MouseEvent) => {
  // With one of these, the browser does something else with the link.
  if (!altKey && !ctrlKey && !metaKey && !shiftKey) {
    focusSearchField();
  }
};

const PLACES = [
  { icon: Home01Icon, name: "Home", onClick: undefined, to: "/watchlist" },
  { icon: Search01Icon, name: "Search", onClick: onSearch, to: "/search" },
  { icon: News01Icon, name: "News", onClick: undefined, to: "/news" },
] as const;

/**
 * The way between the app's pages on a small window. A large one has the search and a stock's
 * news on the watchlist itself. It floats at the bottom, in the middle of the window, and is as
 * wide as the theme switcher in the corner leaves room for. On a phone too narrow even for
 * its least width, it moves left until it is clear of the switcher. The switcher keeps out of
 * the screen's safe areas, and this goes by where that puts it.
 */
export const AppNav = () => {
  const here = useLocation({
    select: ({ pathname }) =>
      PLACES.findIndex(({ to }) => pathname.startsWith(to)),
  });

  return (
    <nav
      aria-label="Pages"
      className="fixed bottom-[calc(0.625rem+env(safe-area-inset-bottom))] left-[min(50%,calc(100%-12.1875rem-env(safe-area-inset-right)))] z-50 w-[clamp(9.375rem,calc(100%-15rem-2*env(safe-area-inset-right)),15rem)] -translate-x-1/2 rounded-full bg-primary p-1.5 text-primary-foreground shadow-lg lg:hidden"
    >
      <div className="relative grid grid-cols-3">
        {PLACES.map(({ icon, name, onClick, to }) => (
          <Link
            key={to}
            to={to}
            // The page is what counts, whatever its charts are set to.
            activeOptions={{ includeSearch: false }}
            aria-label={name}
            onClick={onClick}
            className="group grid h-13 place-items-center rounded-full pb-1 outline-hidden transition-[scale] duration-150 focus-visible:ring-3 focus-visible:ring-primary-foreground/70 active:scale-90 motion-reduce:transition-none"
          >
            <HugeiconsIcon
              icon={icon}
              strokeWidth={2}
              className="size-6.5 opacity-65 transition-opacity duration-200 group-hover:opacity-100 group-aria-[current=page]:opacity-100 motion-reduce:transition-none"
            />
          </Link>
        ))}
        {/* One dot for all of them: it goes from the page that was left to the one that is on. */}
        <span
          aria-hidden="true"
          style={{ translate: `${here * 100}%` }}
          className="pointer-events-none absolute bottom-1 left-0 grid w-1/3 place-items-center transition-[translate] duration-350 ease-[cubic-bezier(0.3,1.3,0.5,1)] motion-reduce:transition-none"
        >
          <span className="size-1.5 rounded-full bg-current" />
        </span>
      </div>
    </nav>
  );
};
