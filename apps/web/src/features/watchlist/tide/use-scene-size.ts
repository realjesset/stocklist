import { useCallback, useState } from "react";

import type { Scene } from "./float";

/** How much room an element has, and how large text is in it. Goes on with `ref={measure}`. */
export const useSceneSize = () => {
  const [scene, setScene] = useState<Scene>();

  const measure = useCallback((element: HTMLElement | null) => {
    const read = () => {
      if (!element) {
        return;
      }
      const { fontSize } = getComputedStyle(document.documentElement);
      const rem = Number(fontSize.replace("px", ""));
      const { clientHeight: height, clientWidth: width } = element;
      // Nothing can be laid out in no room, or by a text size that is no length.
      if (width <= 0 || height <= 0 || !(rem > 0)) {
        return;
      }
      setScene((before) =>
        before?.height === height &&
        before.width === width &&
        before.rem === rem
          ? before
          : { height, rem, width }
      );
    };
    // Before the first paint: nothing is drawn without it.
    read();
    const observer = new ResizeObserver(read);
    if (element) {
      observer.observe(element);
    }
    return () => {
      observer.disconnect();
    };
  }, []);

  return { measure, scene };
};
