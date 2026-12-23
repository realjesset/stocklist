import { useCallback, useState } from "react";

/** The height of an element that may change or go away: 0 without one. Goes on with `ref={measure}`. */
export const useHeight = () => {
  const [height, setHeight] = useState(0);

  const measure = useCallback((element: HTMLElement | null) => {
    const observer = new ResizeObserver(() => {
      setHeight(element?.offsetHeight ?? 0);
    });
    if (element) {
      observer.observe(element);
    }
    return () => {
      observer.disconnect();
      setHeight(0);
    };
  }, []);

  return { height, measure };
};
