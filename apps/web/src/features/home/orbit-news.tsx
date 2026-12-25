import type { ComponentType } from "react";

import {
  Analyst,
  Correction,
  Moonshot,
  Patience,
  Portfolio,
  Timing,
} from "./memes";
import { STORIES, useStories } from "./sample-stories";
import type { StoryId } from "./sample-stories";

interface Meme {
  bottom: string;
  Picture: ComponentType;
  top: string;
}

/** What each story is drawn as here, with what is written over it. */
const MEMES: Record<StoryId, Meme> = {
  analyst: { Picture: Analyst, bottom: "Or down", top: "It could go up" },
  correction: {
    Picture: Correction,
    bottom: "Healthy correction",
    top: "It's just a",
  },
  moonshot: { Picture: Moonshot, bottom: "Out of fuel", top: "To the moon" },
  patience: {
    Picture: Patience,
    bottom: "Checks at 3 am",
    top: "Long-term plan",
  },
  portfolio: {
    Picture: Portfolio,
    bottom: "Four tech stocks",
    top: "Diversified",
  },
  timing: { Picture: Timing, bottom: "Sells low", top: "Buys high" },
};

/** The phone's news. All of it is made up, and nobody could think otherwise. */
export const OrbitNews = () => {
  const { ending, onPress, open } = useStories();

  return (
    <div className="home-scroll h-full overflow-y-auto px-4 pt-3 pb-24">
      <h2 className="font-heading text-3xl leading-none font-extrabold tracking-tight">
        News
      </h2>
      <p className="mt-1.5 leading-tight">Not financial advice. Not news.</p>
      <ul className="mt-4 flex flex-col gap-5">
        {STORIES.map(({ headline, id, source, story }) => {
          const { bottom, Picture, top } = MEMES[id];
          return (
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
                  onPress(id);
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
          );
        })}
      </ul>
      <output className="mt-6 block text-center text-balance">{ending}</output>
    </div>
  );
};
