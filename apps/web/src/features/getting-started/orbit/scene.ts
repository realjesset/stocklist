import {
  BufferGeometry,
  DirectionalLight,
  HemisphereLight,
  Material,
  Mesh,
  NeutralToneMapping,
  PerspectiveCamera,
  Scene,
  WebGLRenderer,
} from "three";

import { createMonitor } from "@/lib/effects/monitor";
import {
  getQuality,
  getTier,
  isForced,
  isSuspect,
  reportStart,
  stepDown,
  subscribeTier,
} from "@/lib/effects/quality";
import { QUALITY } from "@/lib/effects/tuning";
import type { Quality } from "@/lib/effects/tuning";
import type { Mode } from "@/lib/theme/store";

import { audition, isSoftware, timeDraw } from "./audition";
import { listen } from "./gestures";
import { dismissGuest, guestOf } from "./guest";
import { makeSurroundings } from "./pieces";
import { DISTANCE, FIELD, HEIGHT, createWheel } from "./wheel";
import type { WheelOptions } from "./wheel";

/*
 * The carousel on its canvas: when it is drawn, how large and how well. What is drawn, and how
 * that moves, is in wheel.ts.
 */

/** In seconds, for a frame that has none before it. */
const FIRST_FRAME = 1 / 60;
/**
 * At rest, frames closer together than this many milliseconds are left out: a display of 120 Hz
 * draws 60 a second then. Not more, or one of 90 would drop to 45.
 */
const IDLE_MS = 10;
/** Milliseconds that the browser has to give a lost context back. */
const LOST_FOR = 3000;

export interface OrbitScene {
  dispose: () => void;
  /** Turns to the category, the short way round. */
  goTo: (index: number) => void;
  /** Turns by a number of categories. */
  move: (by: number) => void;
  setMode: (mode: Mode) => void;
  setPicked: (picked: ReadonlySet<string>) => void;
}

export interface OrbitOptions extends Omit<
  WheelOptions,
  "hosting" | "quality"
> {
  canvas: HTMLCanvasElement;
  /** It cannot be drawn any more. */
  onFailed: () => void;
  /** The one in front was tapped. */
  onTap: () => void;
  /** The element that the hero is to fill. */
  stage: HTMLElement;
}

const build = (
  renderer: WebGLRenderer,
  { canvas, onFailed, onTap, stage, ...options }: OrbitOptions
): OrbitScene => {
  const { still } = options;
  if (isSoftware(renderer)) {
    reportStart("low");
  }
  let quality = getQuality();
  const monitor = createMonitor(stepDown);
  // A tier that is held is not judged: there would be nothing to do about what is found.
  const judged = !still && !isForced();

  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FIELD, 1, 1, 60);
  camera.position.z = DISTANCE;
  let surroundings = makeSurroundings(renderer);
  scene.environment = surroundings.texture;
  scene.environmentIntensity = 0.75;
  const sun = new DirectionalLight("#fff4e2", 2.1);
  sun.position.set(-5, 8, 9);
  scene.add(sun, new HemisphereLight("#ffffff", "#c9b8a0", 0.5));

  const guestId = options.ids[options.start];
  /** Until the guest that came along from the page before has handed over (guest.ts). */
  let hosting = !still && guestOf(guestId) !== undefined;
  if (!hosting) {
    // It is none of the categories here, or nothing is to move.
    dismissGuest();
  }
  const wheel = createWheel(scene, { ...options, hosting, quality });

  let frame = 0;
  /** When the frame before was, unless there was none just before. */
  let last: number | undefined;
  /** What is to be drawn has been compiled, and there is a context to draw it with. */
  let ready = false;
  let lost: number | undefined;
  let gone = false;
  let failed = false;
  let inView = true;
  /** The tier has changed, and what is drawn has not yet. */
  let outdated = false;

  /** Counts the compilations: one that a lost context interrupted has no say any more. */
  let compilation = 0;

  /** How many of the wheel's units a pixel of the page is. */
  let unit = 1;
  /** The canvas in the page's pixels, and as it was last given to the renderer. */
  let width = 0;
  let height = 0;
  let fitted = { height: 0, ratio: 0, width: 0 };

  /** Tells the guest where the hero is, and shows that instead once the guest is there. */
  const receive = () => {
    const guest = guestOf(guestId);
    const hero = wheel.hero();
    if (guest && hero) {
      const page = canvas.getBoundingClientRect();
      const { position, rotation, scale } = hero;
      // As the camera has it: in front of the page it is larger, and further from the middle.
      // The guest's camera has its middle elsewhere wherever the canvas does not fill the window.
      const seen = DISTANCE / (DISTANCE - position.z) / unit;
      const there = guest.follow({
        size: scale.y * seen,
        turn: [rotation.x, rotation.y, rotation.z],
        x: page.left + width / 2 + position.x * seen,
        y: page.top + height / 2 - position.y * seen,
        z: position.z / unit,
      });
      if (!there) {
        return;
      }
    }
    hosting = false;
    wheel.greet(guest?.clock());
    wheel.advance(0);
    dismissGuest();
  };

  const draw = (seconds: number) => {
    wheel.advance(seconds);
    renderer.render(scene, camera);
  };

  /** Asks for a frame. While things move by themselves, there is always one coming. */
  const wake = () => {
    if (frame === 0 && ready && inView && !gone) {
      frame = requestAnimationFrame(run);
    }
  };

  /** The frames stop here: the time until the next one is not the length of one. */
  const pause = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = undefined;
    monitor.pause();
  };

  /** It cannot be drawn, or not any more: nothing further is, and the page is told once. */
  const fail = () => {
    if (gone || failed) {
      return;
    }
    failed = true;
    ready = false;
    pause();
    onFailed();
  };
  // Three reports a shader that does not link here, and nowhere else: `compileAsync` resolves
  // all the same, and what the shader was for is then missing from the picture.
  renderer.debug.onShaderError = (gl, program) => {
    // It takes the place of three's own report.
    console.error("A shader did not link", gl.getProgramInfoLog(program));
    fail();
  };

  /** Goes on after a wait. What is thrown there has nobody else to catch it. */
  const attempt = async (work: () => Promise<void>) => {
    try {
      await work();
    } catch {
      fail();
    }
  };

  /**
   * Gives the canvas the pixels that the tier allows. A new size empties it, so there has to
   * be a draw right after. False if it has that size already.
   */
  const fit = ({ maxPixels, maxRatio }: Quality) => {
    const ratio = Math.min(
      window.devicePixelRatio,
      maxRatio,
      Math.sqrt(maxPixels / (width * height))
    );
    if (
      width === 0 ||
      (width === fitted.width &&
        height === fitted.height &&
        ratio === fitted.ratio)
    ) {
      return false;
    }
    renderer.setDrawingBufferSize(width, height, ratio);
    fitted = { height, ratio, width };
    return true;
  };

  /** Finds the room that the page leaves, and draws at once if there is something to draw. */
  const layOut = () => {
    const page = canvas.getBoundingClientRect();
    const box = stage.getBoundingClientRect();
    if (
      page.width === 0 ||
      page.height === 0 ||
      box.width === 0 ||
      box.height === 0
    ) {
      return;
    }
    ({ height, width } = page);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    unit = HEIGHT / height;
    wheel.setRoom({
      aspect: camera.aspect,
      height: box.height * unit,
      middleX: (box.left + box.width / 2 - page.left - width / 2) * unit,
      middleY: (page.top + height / 2 - box.top - box.height / 2) * unit,
      width: box.width * unit,
    });
    if (ready) {
      // The stage alone changes with the length of the name, at every turn. That is no reason to
      // stop judging: turning is what is slow.
      if (fit(quality)) {
        monitor.hold();
      }
      // Now and not in the next frame, or the object would come after the page around it.
      draw(0);
      wake();
    }
  };

  /**
   * Compiles off the main path, so that nothing stutters. Until it is done nothing is drawn, and
   * the last picture stays. False if there is nothing to go on with.
   */
  const compile = async () => {
    compilation += 1;
    const current = compilation;
    // Not after a failure either: three reports a shader that does not link and resolves.
    const isCurrent = () =>
      !gone && !failed && lost === undefined && current === compilation;
    ready = false;
    pause();
    try {
      await renderer.compileAsync(scene, camera);
    } catch {
      if (isCurrent()) {
        fail();
      }
      return false;
    }
    if (!isCurrent()) {
      return false;
    }
    ready = true;
    return true;
  };

  /** Draws from here on what the tier asks for. */
  const adapt = async () => {
    outdated = false;
    const before = quality;
    quality = getQuality();
    wheel.setQuality(quality);
    monitor.hold();
    if (quality.clearcoat !== before.clearcoat && !(await compile())) {
      return;
    }
    layOut();
  };

  const run = (now: number) => {
    frame = 0;
    if (outdated) {
      void attempt(adapt);
      return;
    }
    // Not while the monitor probes: that times every frame of the display.
    if (
      last !== undefined &&
      now - last < IDLE_MS &&
      wheel.isIdle() &&
      !monitor.needsRest()
    ) {
      wake();
      return;
    }
    const seconds = last === undefined ? FIRST_FRAME : (now - last) / 1000;
    last = now;
    // The lowest tier has nothing below it to step down to.
    if (
      judged &&
      getTier() !== "low" &&
      !monitor.frame(now, wheel.isMoving())
    ) {
      wake();
      return;
    }
    if (hosting) {
      receive();
    }
    draw(Math.min(seconds, quality.longestFrame));
    if (wheel.isAsleep() && !hosting) {
      pause();
    } else {
      wake();
    }
  };

  /** Has the device show what it can do, before any of it is seen. */
  const tryOut = () => {
    const { entrance } = wheel;
    fit(QUALITY.high);
    entrance.jump(1);
    const tier = audition(
      timeDraw(renderer, () => {
        draw(0);
      })
    );
    if (!still) {
      entrance.jump(0);
      entrance.target = 1;
    }
    // What follows may have to compile first, and this would show until then.
    renderer.clear();
    reportStart(tier);
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  const stopGestures = listen(canvas, {
    onDrag: (moved) => {
      wheel.drag(moved * unit);
      wake();
    },
    onDrop: (speed) => {
      wheel.drop(speed * unit * 1000);
      wake();
    },
    onGrab: () => {
      wheel.grab();
      wake();
    },
    onHover: (x, y) => {
      if (!still) {
        wheel.lookAt(x, y);
        wake();
      }
    },
    onStep: (way) => {
      wheel.turn(way);
      wake();
    },
    onTap: (event) => {
      const page = canvas.getBoundingClientRect();
      const x = (event.clientX - page.left - page.width / 2) * unit;
      const y = (page.top + page.height / 2 - event.clientY) * unit;
      if (wheel.tap(x, y)) {
        onTap();
      }
      wake();
    },
  });
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      ready = false;
      pause();
      window.clearTimeout(lost);
      lost = window.setTimeout(fail, LOST_FOR);
    },
    { signal }
  );
  canvas.addEventListener(
    "webglcontextrestored",
    () => {
      window.clearTimeout(lost);
      lost = undefined;
      void attempt(goOn);
    },
    { signal }
  );
  document.addEventListener(
    "visibilitychange",
    () => {
      last = undefined;
      monitor.hold();
    },
    { signal }
  );
  const views = new IntersectionObserver((entries) => {
    inView = entries.at(-1)?.isIntersecting ?? true;
    if (inView) {
      monitor.hold();
      wake();
    } else {
      pause();
    }
  });
  views.observe(canvas);
  const resizes = new ResizeObserver(layOut);
  resizes.observe(canvas);
  resizes.observe(stage);
  const stopTier = subscribeTier(() => {
    outdated = true;
    wake();
  });

  /** Draws again with a context that came back. From here on nothing else waits for it. */
  const goOn = async () => {
    // Three uploads everything again but this: it was drawn, and there is nothing to upload.
    surroundings.dispose();
    surroundings = makeSurroundings(renderer);
    scene.environment = surroundings.texture;
    if (await compile()) {
      monitor.hold();
      layOut();
    }
  };
  const begin = async () => {
    if (!(await compile())) {
      return;
    }
    // All of it once, also what is outside the window: it is uploaded now, not while it turns.
    fit(quality);
    renderer.render(scene, camera);
    if (isSuspect()) {
      tryOut();
    }
    if (outdated) {
      await adapt();
    } else {
      layOut();
    }
  };
  layOut();
  void attempt(begin);

  return {
    dispose: () => {
      gone = true;
      pause();
      window.clearTimeout(lost);
      listeners.abort();
      stopGestures();
      stopTier();
      views.disconnect();
      resizes.disconnect();
      wheel.dispose();
      scene.traverse((part) => {
        if (part instanceof Mesh) {
          const held: unknown[] = [part.geometry, part.material].flat();
          for (const resource of held) {
            if (
              resource instanceof BufferGeometry ||
              resource instanceof Material
            ) {
              resource.dispose();
            }
          }
        }
      });
      surroundings.dispose();
      renderer.dispose();
      // Browsers allow only a few contexts. A canvas that stays gets its next scene in this one.
      if (!canvas.isConnected) {
        renderer.forceContextLoss();
      }
    },
    goTo: (index) => {
      wheel.goTo(index);
      wake();
    },
    move: (by) => {
      wheel.turn(by);
      wake();
    },
    setMode: (next) => {
      wheel.setMode(next);
      // The page changes its colours as well, and that takes time of its own.
      monitor.hold();
      wake();
    },
    setPicked: (next) => {
      wheel.setPicked(next);
      wake();
    },
  };
};

/** Throws where the browser has no WebGL. */
export const createOrbit = (options: OrbitOptions): OrbitScene => {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    canvas: options.canvas,
    powerPreference: "high-performance",
  });
  try {
    return build(renderer, options);
  } catch (error) {
    renderer.dispose();
    throw error;
  }
};
