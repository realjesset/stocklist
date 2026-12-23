import { useState } from "react";

/** Whether it has been true at any time. */
export const useEver = (now: boolean) => {
  const [ever, setEver] = useState(now);
  if (now && !ever) {
    setEver(true);
  }
  return ever;
};
