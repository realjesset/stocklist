/** Whether whoever uses this device has asked for less motion. */
export const isCalm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Felt, where the browser can. Safari cannot. */
export const buzz = (ms: number) => {
  if ("vibrate" in navigator) {
    navigator.vibrate(ms);
  }
};
