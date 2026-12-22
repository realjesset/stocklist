import { useCallback, useLayoutEffect, useRef } from "react";

interface CapturedRects {
  items: Map<string, DOMRect>;
  titles: Map<string, DOMRect>;
}

interface FlipMotion {
  duration: number;
  easing: string;
}

const prefersReducedMotion = (): boolean =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const currentMotion = (): FlipMotion => {
  const dither =
    typeof document !== "undefined" &&
    document.documentElement.dataset.skin === "dither";
  return dither
    ? { duration: 175, easing: "steps(4, end)" }
    : { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" };
};

const animateSurfaceMorph = (
  surface: HTMLElement | undefined,
  prevRect: DOMRect,
  nextRect: DOMRect,
  motion: FlipMotion
): Animation | null => {
  if (!surface || nextRect.width <= 0 || nextRect.height <= 0) {
    return null;
  }
  const dx = prevRect.left - nextRect.left;
  const dy = prevRect.top - nextRect.top;
  const sx = prevRect.width / nextRect.width;
  const sy = prevRect.height / nextRect.height;

  const moved =
    Math.abs(dx) > 0.5 ||
    Math.abs(dy) > 0.5 ||
    Math.abs(sx - 1) > 0.01 ||
    Math.abs(sy - 1) > 0.01;
  if (!moved) {
    return null;
  }

  return surface.animate(
    [
      {
        transformOrigin: "top left",
        transform: `translate3d(${dx}px, ${dy}px, 0) scale(${sx}, ${sy})`,
      },
      {
        transformOrigin: "top left",
        transform: "translate3d(0, 0, 0) scale(1, 1)",
      },
    ],
    motion
  );
};

const animateTranslate = (
  node: HTMLElement,
  prevRect: DOMRect,
  nextRect: DOMRect,
  motion: FlipMotion
): Animation | null => {
  const dx = prevRect.left - nextRect.left;
  const dy = prevRect.top - nextRect.top;
  if (Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5) {
    return null;
  }
  return node.animate(
    [
      { transform: `translate3d(${dx}px, ${dy}px, 0)` },
      { transform: "translate3d(0, 0, 0)" },
    ],
    motion
  );
};

/**
 * Interruptible FLIP layout choreographer for in-place category transformations.
 *
 * Captures bounding rects of every category wrapper and title before `openId` changes,
 * then plays GPU-composited `transform` animations after React commits:
 * - The morphing backing plate (`surfaceRef`) scales and translates from the origin tile
 *   to the expanded surface without stretching inner text.
 * - The category title translates directly from its closed position to the expanded header.
 * - Sibling tiles glide smoothly into their shifted grid cells.
 */
export const useFlipGrid = (openId: string | null) => {
  const itemNodes = useRef(new Map<string, HTMLElement>());
  const surfaceNodes = useRef(new Map<string, HTMLElement>());
  const titleNodes = useRef(new Map<string, HTMLElement>());
  const activeAnimations = useRef<Animation[]>([]);
  const pendingCapture = useRef<CapturedRects | null>(null);
  const previousOpenId = useRef<string | null>(openId);

  const registerItem = useCallback(
    (id: string) => (node: HTMLElement | null) => {
      if (node) {
        itemNodes.current.set(id, node);
      } else {
        itemNodes.current.delete(id);
      }
    },
    []
  );

  const registerSurface = useCallback(
    (id: string) => (node: HTMLElement | null) => {
      if (node) {
        surfaceNodes.current.set(id, node);
      } else {
        surfaceNodes.current.delete(id);
      }
    },
    []
  );

  const registerTitle = useCallback(
    (id: string) => (node: HTMLElement | null) => {
      if (node) {
        titleNodes.current.set(id, node);
      } else {
        titleNodes.current.delete(id);
      }
    },
    []
  );

  const captureBeforeChange = useCallback(() => {
    if (prefersReducedMotion()) {
      pendingCapture.current = null;
      return;
    }

    const items = new Map<string, DOMRect>();
    const titles = new Map<string, DOMRect>();

    for (const [id, node] of itemNodes.current) {
      items.set(id, node.getBoundingClientRect());
    }
    for (const [id, node] of titleNodes.current) {
      titles.set(id, node.getBoundingClientRect());
    }

    for (const anim of activeAnimations.current) {
      anim.cancel();
    }
    activeAnimations.current = [];
    pendingCapture.current = { items, titles };
  }, []);

  useLayoutEffect(() => {
    const captured = pendingCapture.current;
    const prevId = previousOpenId.current;
    pendingCapture.current = null;
    previousOpenId.current = openId;

    if (!captured || prefersReducedMotion()) {
      return;
    }

    const motion = currentMotion();
    const launched: Animation[] = [];

    for (const [id, node] of itemNodes.current) {
      const prevRect = captured.items.get(id);
      if (!prevRect) {
        continue;
      }
      const nextRect = node.getBoundingClientRect();
      const anim =
        id === openId || id === prevId
          ? animateSurfaceMorph(
              surfaceNodes.current.get(id),
              prevRect,
              nextRect,
              motion
            )
          : animateTranslate(node, prevRect, nextRect, motion);
      if (anim) {
        launched.push(anim);
      }
    }

    for (const [id, titleNode] of titleNodes.current) {
      if (id !== openId && id !== prevId) {
        continue;
      }
      const prevTitle = captured.titles.get(id);
      if (!prevTitle) {
        continue;
      }
      const anim = animateTranslate(
        titleNode,
        prevTitle,
        titleNode.getBoundingClientRect(),
        motion
      );
      if (anim) {
        launched.push(anim);
      }
    }

    activeAnimations.current = launched;
  }, [openId]);

  return {
    captureBeforeChange,
    registerItem,
    registerSurface,
    registerTitle,
  };
};
