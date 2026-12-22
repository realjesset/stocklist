import { useEffect, useRef } from "react";

import { startBackdrop } from "@/lib/theme/backdrop";
import { useAppliedTheme } from "@/lib/theme/store";

/**
 * The dither skin's animated background for the page it is put on. Hidden, and idle, in the
 * classic skin.
 */
const DitherBackdrop = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const active = useAppliedTheme().skin === "dither";

  useEffect(() => {
    const canvas = canvasRef.current;
    return active && canvas ? startBackdrop(canvas) : undefined;
  }, [active]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 hidden size-full [image-rendering:pixelated] dither:block"
    />
  );
};

export { DitherBackdrop };
