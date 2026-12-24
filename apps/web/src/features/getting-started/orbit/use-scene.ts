import { useEffect, useEffectEvent, useRef } from "react";

import type { Mode } from "@/lib/theme/store";
import { useMediaQuery } from "@/lib/use-media-query";

import type { OrbitScene } from "./scene";

/** Not a static import: three is large, and the classic skin has no use for it. */
const loadScene = async () => await import("./scene");

/**
 * Keeps the 3D scene for as long as the page shows it, and up to date. It takes a while to load:
 * until then the page moves on without it, and it starts from there.
 */
export const useScene = ({
  chosen,
  front,
  ids,
  mode,
  onFront,
  onSpeed,
  onTap,
  onUnable,
}: {
  chosen: ReadonlySet<string>;
  front: number;
  /** Another list makes another scene. */
  ids: readonly string[];
  mode: Mode;
  /** Another category is in front, or about to be. `way` is 1 if the wheel turns to the next. */
  onFront: (index: number, way: number) => void;
  /** How fast the wheel turns, in categories per second. */
  onSpeed: (speed: number) => void;
  /** The one in front was tapped. */
  onTap: () => void;
  /** The browser cannot draw it, or not any more. */
  onUnable: () => void;
}) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<OrbitScene>(null);
  // A scene is still or it is not: when the setting changes, another one takes its place.
  const still = useMediaQuery("(prefers-reduced-motion: reduce)");

  const frontNow = useEffectEvent(onFront);
  const speedNow = useEffectEvent(onSpeed);
  const tapNow = useEffectEvent(onTap);
  const failNow = useEffectEvent(onUnable);
  const latest = useEffectEvent(() => ({ chosen, front, mode }));

  useEffect(() => {
    let left = false;
    const start = async () => {
      try {
        const { createOrbit } = await loadScene();
        if (left || !canvasRef.current || !stageRef.current) {
          return;
        }
        const now = latest();
        sceneRef.current = createOrbit({
          canvas: canvasRef.current,
          ids,
          mode: now.mode,
          onFailed: () => {
            failNow();
          },
          onFront: (index, way) => {
            frontNow(index, way);
          },
          onSpeed: (speed) => {
            speedNow(speed);
          },
          onTap: () => {
            tapNow();
          },
          picked: now.chosen,
          stage: stageRef.current,
          start: now.front,
          still,
        });
      } catch {
        // No WebGL, or its code could not be fetched.
        if (!left) {
          failNow();
        }
      }
    };
    void start();
    return () => {
      left = true;
      sceneRef.current?.dispose();
      sceneRef.current = null;
    };
  }, [ids, still]);

  useEffect(() => {
    sceneRef.current?.setMode(mode);
  }, [mode]);

  useEffect(() => {
    sceneRef.current?.setPicked(chosen);
  }, [chosen]);

  return {
    canvasRef,
    /** Turns to the category, the short way round. */
    goTo: (index: number) => {
      if (sceneRef.current) {
        sceneRef.current.goTo(index);
      } else if (index !== front) {
        const ahead = (index - front + ids.length) % ids.length;
        onFront(index, ahead < ids.length / 2 ? 1 : -1);
      }
    },
    move: (way: -1 | 1) => {
      if (sceneRef.current) {
        sceneRef.current.move(way);
      } else {
        onFront((front + way + ids.length) % ids.length, way);
      }
    },
    stageRef,
  };
};
