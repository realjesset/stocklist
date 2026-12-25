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
const MEMES: readonly Meme[] = [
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

/** The phone's news. All of it is made up, and nobody could think otherwise. */
export const SampleNews = () => {
  const [open, setOpen] = useState<string>();
  const [read, setRead] = useState<readonly string[]>([]);

  return (
    <div className="home-scroll h-full overflow-y-auto px-4 pt-3 pb-24">
      <h2 className="font-heading text-3xl leading-none font-extrabold tracking-tight">
        News
      </h2>
      <p className="mt-1.5 leading-tight">Not financial advice. Not news.</p>
      <ul className="mt-4 flex flex-col gap-5">
        {MEMES.map(({ bottom, headline, id, Picture, source, story, top }) => (
          <li
            key={id}
            className="home-meme overflow-hidden rounded-3xl bg-white"
          >
            <button
              type="button"
              aria-expanded={open === id}
              aria-labelledby={`meme-${id}`}
              // The joke is in what stands around the headline.
              aria-describedby={`meme-${id}-top meme-${id}-bottom meme-${id}-source`}
              onClick={() => {
                setOpen(open === id ? undefined : id);
                if (!read.includes(id)) {
                  setRead([...read, id]);
                }
              }}
              className="block w-full text-left outline-hidden"
            >
              <span className="relative block">
                <svg
                  viewBox="0 0 320 180"
                  aria-hidden="true"
                  className="w-full"
                >
                  <Picture />
                </svg>
                <span id={`meme-${id}-top`} className="home-caption top-2">
                  {top}
                </span>
                <span
                  id={`meme-${id}-bottom`}
                  className="home-caption bottom-2"
                >
                  {bottom}
                </span>
              </span>
              <span className="block p-3.5">
                <span
                  id={`meme-${id}-source`}
                  className="block text-xs font-bold"
                >
                  {source}
                </span>
                <span
                  id={`meme-${id}`}
                  className="mt-1 block font-heading text-lg leading-tight font-extrabold"
                >
                  {headline}
                </span>
              </span>
            </button>
            {open === id && (
              <p className="px-3.5 pb-3.5 text-sm leading-snug">{story}</p>
            )}
          </li>
        ))}
      </ul>
      <output className="mt-6 block text-center text-balance">
        {read.length === MEMES.length
          ? "You read all of it. You now know as much as the experts."
          : "That is all the news that fits the narrative."}
      </output>
    </div>
  );
};
