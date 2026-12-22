export const prefersStill = () =>
  matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * Sends a copy of a stock's symbol from its place on the board down to the watchlist. It is
 * only a picture on top of the page: nothing waits for it, and taps go through it.
 */
export const hop = (symbol: string, from: HTMLElement, to: HTMLElement) => {
  if (prefersStill()) {
    return;
  }
  const start = from.getBoundingClientRect();
  const end = to.getBoundingClientRect();
  const picture = document.createElement("span");
  picture.textContent = symbol;
  picture.setAttribute("aria-hidden", "true");
  picture.className =
    "pointer-events-none fixed z-30 rounded-md bg-primary px-2 py-1 font-heading font-semibold text-primary-foreground dither:font-normal";
  picture.style.left = `${start.left}px`;
  picture.style.top = `${start.top}px`;
  document.body.append(picture);

  // The newest symbol is the first one after the word "Watchlist".
  const list = to.querySelector("li")?.getBoundingClientRect();
  const x = (list?.left ?? end.left) - start.left;
  const y = end.top - start.top;
  const isPixel = document.documentElement.dataset.skin === "dither";
  const flight = picture.animate(
    [
      { opacity: 1, transform: "none" },
      { offset: 0.8, opacity: 1 },
      { opacity: 0, transform: `translate(${x}px, ${y}px)` },
    ],
    {
      duration: 380,
      easing: isPixel ? "steps(8, end)" : "cubic-bezier(0.5, 0, 0.2, 1)",
    }
  );
  flight.addEventListener("finish", () => {
    picture.remove();
  });
};
