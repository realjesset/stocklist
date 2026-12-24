import { useSyncExternalStore } from "react";

/*
 * Whether the carousel can be drawn here. Where it cannot, for want of WebGL or because the
 * context was lost for good, the classic skin stands in for both steps until the page is loaded
 * again: asking once more at every return to the categories would show an empty stage each time.
 */

/** Three draws with WebGL 2 only. Asked before its code is fetched: an empty stage would show. */
const canDraw = () => {
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    // Browsers allow only a few contexts, and this one has served.
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
};

/** Undefined until it is asked for the first time. */
let unable: boolean | undefined;
const listeners = new Set<() => void>();

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const markUnable = () => {
  if (unable === true) {
    return;
  }
  unable = true;
  for (const listener of listeners) {
    listener();
  }
};

/** `wanted`: the orbit skin is on. Before that nothing is asked of the browser. */
export const useUnable = (wanted: boolean) =>
  useSyncExternalStore(subscribe, () => {
    if (!wanted) {
      return false;
    }
    unable ??= !canDraw();
    return unable;
  });
