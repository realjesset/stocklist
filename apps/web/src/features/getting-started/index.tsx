import { useNavigate } from "@tanstack/react-router";

import { finishWatchlist } from "@/lib/watchlist/store";

import type { Step } from "./flow";
import { forgetPassed } from "./passed";
import { Picker } from "./picker";

/** Getting started: choosing in two steps, and on to the watchlist. */
export const GettingStarted = ({ step }: { step: Step }) => {
  const navigate = useNavigate();

  const finish = async () => {
    finishWatchlist();
    await navigate({ to: "/watchlist" });
    // Not before the cards are gone: they still count the stocks that were turned down.
    forgetPassed();
  };

  return (
    <Picker
      step={step}
      onFinish={() => {
        void finish();
      }}
    />
  );
};
