import { useState } from "react";

import { Button } from "@/components/ui/button";
import {
  finishWatchlist,
  resetWatchlist,
  useWatchlist,
} from "@/lib/watchlist/store";

import type { Step } from "./flow";
import { forgetPassed } from "./orbit/deal";
import { Picker } from "./picker";

/** Stands in for the page after getting started, which does not exist yet. */
const Finished = ({ onRestart }: { onRestart: () => void }) => {
  const { symbols } = useWatchlist();

  return (
    <main className="mx-auto flex min-h-svh max-w-md flex-col items-center justify-center gap-6 px-6 text-center">
      <h1 className="font-heading text-2xl font-semibold">The end, for now</h1>
      <p className="text-muted-foreground">
        {symbols.length === 0
          ? "Nothing on the watchlist."
          : `On the watchlist: ${symbols.join(", ")}`}
      </p>
      <Button variant="outline" onClick={onRestart}>
        Start over
      </Button>
    </main>
  );
};

/** Getting started: choosing in two steps, and the end of it. */
export const GettingStarted = ({ step }: { step: Step }) => {
  // Where it was finished: going back to the other step from there goes on with that one.
  const [finishedAt, setFinishedAt] = useState<Step>();

  if (finishedAt === step) {
    return (
      <Finished
        onRestart={() => {
          setFinishedAt(undefined);
          resetWatchlist();
          forgetPassed();
        }}
      />
    );
  }
  return (
    <Picker
      step={step}
      onFinish={() => {
        finishWatchlist();
        setFinishedAt(step);
      }}
      onMove={() => {
        // On to the other step again, also after it was finished there.
        setFinishedAt(undefined);
      }}
    />
  );
};
