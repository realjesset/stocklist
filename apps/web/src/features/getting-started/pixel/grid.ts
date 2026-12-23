/** The categories: rows of three keys on a phone, of five on anything larger. */
export const categoryGrid =
  "pb-categories mx-auto grid w-full grid-cols-6 gap-2.5 sm:grid-cols-5 sm:gap-4 lg:gap-6";

/** A key in it. On a phone, the last of the ten is alone in its row, in the middle. */
export const categoryPlace =
  "col-span-2 min-w-0 last:col-start-3 max-[22.4rem]:col-span-3 max-[22.4rem]:last:col-start-auto sm:col-span-1 sm:last:col-start-auto";

/** A category's plate and its stocks. `gridOf` in index.tsx works with the same sizes. */
export const stockGrid =
  "grid grid-cols-3 gap-2.5 sm:grid-cols-4 sm:gap-3 lg:grid-cols-9 lg:gap-3.5";
