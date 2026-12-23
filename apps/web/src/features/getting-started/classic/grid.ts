/** The categories: as high as the window on a large one, in rows of the same height. */
export const categoryGrid =
  "grid grid-cols-1 gap-0.5 sm:grid-cols-2 sm:gap-x-10 lg:min-h-[calc(100svh-8.5rem)] lg:auto-rows-fr lg:grid-cols-1 lg:gap-x-12 xl:grid-cols-2";

/** The chosen categories side by side, each over its stocks. */
export const sectionGrid =
  "grid grid-cols-1 items-start gap-x-10 gap-y-6 sm:grid-cols-2 lg:-mt-3 lg:grid-cols-[repeat(auto-fill,minmax(20rem,1fr))] lg:gap-x-12 lg:gap-y-5";

/** How many stocks each category opens with: more of each when fewer were chosen. */
export const firstFew = (chosen: number) => {
  if (chosen <= 1) {
    return 8;
  }
  return chosen === 2 ? 6 : 4;
};
