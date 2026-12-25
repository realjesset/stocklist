import { useEffect, useState } from "react";

/** The value once it has stayed the same for `ms`. Until then, the one before it. */
export const useSettled = <Value>(value: Value, ms: number) => {
  const [settled, setSettled] = useState(value);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setSettled(value);
    }, ms);
    return () => {
      window.clearTimeout(timer);
    };
  }, [ms, value]);

  return settled;
};
