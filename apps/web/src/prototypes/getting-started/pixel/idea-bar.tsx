import { Link } from "@tanstack/react-router";

import type { Step } from "../flow";
import type { IDEAS, IdeaId } from "./ideas";

/** Switches between the prototypes. It is not part of any of them. */
export const IdeaBar = ({
  current,
  ideas,
  step,
}: {
  current: IdeaId;
  ideas: typeof IDEAS;
  step: Step;
}) => (
  <nav
    aria-label="Pixel ideas"
    className="flex h-10 items-center justify-center gap-1 bg-foreground px-2 text-xs text-background"
  >
    {ideas.map(({ id, name }) => (
      <Link
        key={id}
        replace
        to="/getting-started/$step"
        params={{ step }}
        search={{ idea: id }}
        aria-current={id === current ? "page" : undefined}
        className="flex h-7 items-center rounded-sm px-2.5 whitespace-nowrap opacity-75 outline-hidden hover:opacity-100 focus-visible:ring-2 focus-visible:ring-background aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:opacity-100 sm:px-3"
      >
        {name}
      </Link>
    ))}
  </nav>
);
