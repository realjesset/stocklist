/** Not a static import: three is large, and the classic skin has no use for it. */
export const loadScene = async () => await import("./scene");

/** Fetches it ahead of the page that shows it. */
export const warmScene = async () => {
  try {
    await loadScene();
  } catch {
    // Left to the page, which asks again.
  }
};
