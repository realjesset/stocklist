import { Link, createFileRoute, useRouter } from "@tanstack/react-router";
import { Suspense, lazy, useState } from "react";

import { ThemeSwitcher } from "@/components/theme/theme-switcher";
import { Button } from "@/components/ui/button";

/*
 * Prototypes of the page behind "Get started", one per design, picked in the bar on top.
 * Once one is chosen, this becomes its page and the bar and the other designs go.
 */
const DESIGNS = [
  {
    Design: lazy(async () => await import("@/prototypes/onboarding/fable")),
    id: "fable",
    label: "A",
    name: "Fable",
  },
  {
    Design: lazy(async () => await import("@/prototypes/onboarding/opus")),
    id: "opus",
    label: "B",
    name: "Opus",
  },
  {
    Design: lazy(async () => await import("@/prototypes/onboarding/neon")),
    id: "neon",
    label: "C",
    name: "Neon",
  },
  {
    Design: lazy(async () => await import("@/prototypes/onboarding/astra")),
    id: "astra",
    label: "D",
    name: "Astra",
  },
] as const;

type DesignId = (typeof DESIGNS)[number]["id"];

/** Stands in for the page after onboarding, which does not exist yet. */
const Finished = ({
  onRestart,
  symbols,
}: {
  onRestart: () => void;
  symbols: readonly string[];
}) => (
  <main className="mx-auto flex min-h-(--screen) max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
    <h1 className="font-heading text-2xl font-semibold dither:font-normal">
      End of the prototype
    </h1>
    <p className="text-muted-foreground">
      {symbols.length === 0
        ? "Skipped, with nothing on the watchlist."
        : `On the watchlist: ${symbols.join(", ")}`}
    </p>
    <Button variant="outline" onClick={onRestart}>
      Start over
    </Button>
  </main>
);

/** One design, from its first screen to the end. */
const Flow = ({ Design }: Pick<(typeof DESIGNS)[number], "Design">) => {
  const { history } = useRouter();
  const [picked, setPicked] = useState<string[]>();

  if (picked) {
    return (
      <Finished
        symbols={picked}
        onRestart={() => {
          setPicked(undefined);
        }}
      />
    );
  }
  return (
    <Suspense fallback={<div className="min-h-(--screen)" />}>
      <Design
        onBack={() => {
          history.push("/");
        }}
        onDone={setPicked}
      />
    </Suspense>
  );
};

const OnboardingPrototypes = () => {
  const { design } = Route.useSearch();
  const current = DESIGNS.find(({ id }) => id === design) ?? DESIGNS[0];

  return (
    <div data-scale-with-window="" className="[--screen:calc(100svh-2.5rem)]">
      <nav
        aria-label="Prototypes"
        className="flex h-10 items-center justify-center gap-1 bg-foreground px-2 text-xs text-background"
      >
        {DESIGNS.map(({ id, label, name }) => (
          <Link
            key={id}
            replace
            to="/onboarding"
            search={{ design: id }}
            aria-current={id === current.id ? "page" : undefined}
            className="flex h-7 items-center rounded-md px-3 opacity-70 outline-hidden hover:opacity-100 focus-visible:ring-2 focus-visible:ring-background aria-[current=page]:bg-background aria-[current=page]:font-semibold aria-[current=page]:text-foreground aria-[current=page]:opacity-100"
          >
            {label} · {name}
          </Link>
        ))}
      </nav>
      <Flow key={current.id} Design={current.Design} />
      <ThemeSwitcher />
    </div>
  );
};

export const Route = createFileRoute("/onboarding")({
  component: OnboardingPrototypes,
  validateSearch: (search): { design: DesignId } => ({
    design: DESIGNS.find(({ id }) => id === search.design)?.id ?? "fable",
  }),
});
