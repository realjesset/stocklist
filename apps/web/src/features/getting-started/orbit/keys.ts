/**
 * Whether a key is a step's own to act on: nothing took it yet, no modifier is held, and the
 * focus is inside `scope` or nowhere. On another control, such as the theme switcher, the keys
 * are that one's.
 */
export const isOwnKey = (event: KeyboardEvent, scope: HTMLElement | null) => {
  const { target } = event;
  return (
    !event.defaultPrevented &&
    !event.altKey &&
    !event.ctrlKey &&
    !event.metaKey &&
    (target === document.body ||
      (target instanceof Node && scope?.contains(target) === true))
  );
};
