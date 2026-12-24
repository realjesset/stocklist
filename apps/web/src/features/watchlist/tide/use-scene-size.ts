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
