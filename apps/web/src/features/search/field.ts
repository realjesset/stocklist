/** The `id` of the text field on the search page. The one in the dialog has none. */
export const SEARCH_FIELD_ID = "search-field";
const STAND_IN_ID = "search-stand-in";

/**
 * For the press that leads to the search page. iOS only opens the keyboard for a field that gets
 * the focus during the press itself, and the page comes a moment later. Until then a field that
 * nobody sees has the focus, and the keyboard stays open when the page's own takes it over.
 */
export const focusSearchField = () => {
  const field = document.querySelector<HTMLElement>(`#${SEARCH_FIELD_ID}`);
  if (field) {
    field.focus();
    return;
  }
  const controller = new AbortController();
  const { signal } = controller;
  const standIn = document.createElement("input");
  standIn.id = STAND_IN_ID;
  standIn.setAttribute("aria-label", "Search stocks");
  // The same keyboard as the page's own, and no smaller than 1rem: iOS would zoom in.
  standIn.inputMode = "search";
  standIn.className =
    "pointer-events-none fixed top-0 left-0 size-px text-base opacity-0";
  standIn.addEventListener(
    "blur",
    () => {
      controller.abort();
      standIn.remove();
    },
    { signal }
  );
  // Whoever presses something else in the meantime no longer waits for the page.
  document.addEventListener(
    "pointerdown",
    () => {
      standIn.blur();
    },
    { signal }
  );
  document.body.append(standIn);
  standIn.focus({ preventScroll: true });
};

/** What was typed before the page's own field was there. */
export const readTypedAhead = () =>
  document.querySelector<HTMLInputElement>(`#${STAND_IN_ID}`)?.value ?? "";
