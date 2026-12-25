import { useState } from "react";
import type { ComponentType } from "react";

import {
  Analyst,
  Correction,
  Moonshot,
  Patience,
  Portfolio,
  Timing,
} from "./memes";

interface Meme {
  bottom: string;
  headline: string;
  id: string;
  Picture: ComponentType;
  /** What there is under the headline, once it is pressed. */
  story: string;
  source: string;
  top: string;
}

/* About investors, and never about a company: the ones on this phone are real. */
export const MEMES: readonly Meme[] = [
  {
    bottom: "Sells low",
    headline: "Local man times the market perfectly, backwards",
    id: "timing",
    Picture: Timing,
    source: "The Daily Dip",
    story: "Funds now pay him to tell them what he is about to do.",
    top: "Buys high",
  },
  {
    bottom: "Healthy correction",
    headline: "Portfolio enters its underwater era",
    id: "correction",
    Picture: Correction,
    source: "Bagholder Weekly",
    story: "He says he is in it for the long term. He was not, until Tuesday.",
    top: "It's just a",
  },
  {
    bottom: "Four tech stocks",
    headline: "Investor spreads his risk over one risk",
    id: "portfolio",
    Picture: Portfolio,
    source: "Eggs & Basket",
    story: "For balance, he is looking at a fifth tech stock.",
    top: "Diversified",
  },
  {
    bottom: "Or down",
    headline: "Expert who predicted 9 of the last 2 crashes predicts another",
    id: "analyst",
    Picture: Analyst,
    source: "Hindsight Journal",
    story: "Asked when, he said: soon, or later. The market moved on the news.",
    top: "It could go up",
  },
  {
    bottom: "Checks at 3 am",
    headline: "Long-term investor opens app for 47th time today",
    id: "patience",
    Picture: Patience,
    source: "Sleepless Street",
    story:
      "The market has been closed for eleven hours. He is just making sure.",
    top: "Long-term plan",
  },
  {
    bottom: "Out of fuel",
    headline: "Rocket emoji found not to be a financial plan",
    id: "moonshot",
    Picture: Moonshot,
    source: "Lunar Times",
    story: "Scientists suggest adding a second rocket emoji.",
    top: "To the moon",
  },
];

/** Which story is open, one at a time, and how far someone got through all of them. */
export const useStories = () => {
  const [open, setOpen] = useState<string>();
  const [read, setRead] = useState<readonly string[]>([]);

  return {
    ending:
      read.length === MEMES.length
        ? "You read all of it. You now know as much as the experts."
        : "That is all the news that fits the narrative.",
    onPress: (id: string) => {
      setOpen(open === id ? undefined : id);
      if (!read.includes(id)) {
        setRead([...read, id]);
      }
    },
    open,
  };
};
