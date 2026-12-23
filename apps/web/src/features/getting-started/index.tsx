import { useNavigate } from "@tanstack/react-router";

import { finishWatchlist } from "@/lib/watchlist/store";

import type { Step } from "./flow";
import { Picker } from "./picker";

/** Getting started: choosing in two steps, and on to the watchlist. */
export const GettingStarted = ({ step }: { step: Step }) => {
  const navigate = useNavigate();

  return (
    <Picker
      step={step}
      onFinish={() => {
        finishWatchlist();
        void navigate({ to: "/watchlist" });
      }}
    />
  );
};
