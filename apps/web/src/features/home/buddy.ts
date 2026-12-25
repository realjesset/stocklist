import {
  BufferGeometry,
  CatmullRomCurve3,
  CircleGeometry,
  DirectionalLight,
  Group,
  HemisphereLight,
  Material,
  Mesh,
  NeutralToneMapping,
  PerspectiveCamera,
  Plane,
  Scene,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from "three";

import {
  audition,
  isSoftware,
  timeDraw,
} from "@/features/getting-started/orbit/audition";
import { listen } from "@/features/getting-started/orbit/gestures";
import { dismissGuest } from "@/features/getting-started/orbit/guest";
import type { Guest, Stand } from "@/features/getting-started/orbit/guest";
import { makeJelly } from "@/features/getting-started/orbit/jelly";
import { coatOf, createModel } from "@/features/getting-started/orbit/models";
import { glaze } from "@/features/getting-started/orbit/models/parts";
import {
  flat,
  makeSurroundings,
} from "@/features/getting-started/orbit/pieces";
import {
  DISTANCE,
  FIELD,
  HEIGHT,
  heroIn,
} from "@/features/getting-started/orbit/wheel";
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
import { Spring } from "@/lib/spring";

/*
 * The robot of the carousel, afloat in a swim ring on the water of the first page. The sea is
 * the page's own and lies over the canvas: whatever goes under the waterline is hidden by it.
 */

/** Where the waterline is on the canvas, as a share of its height. As in home.css. */
const WATER = 0.62;
const WATER_Y = HEIGHT * (0.5 - WATER);
/** The robot's radius, in the units of the wheel, where there is the room. */
const LARGEST = 2.5;
/** How far the ring reaches to a side, in radii of the robot, with room to be dragged. */
const REACH = 1.55;
const RING = {
  /** In radians. */
  band: 0.62,
  bands: 4,
  radius: 1.08,
  rope: 0.03,
  /** How far the rope hangs off the ring between two bands. */
  slack: 0.1,
  tube: 0.26,
};
/** Milliseconds. Between frames this close together at rest, one is left out. */
const IDLE_MS = 10;
const STEPS_PER_SECOND = 120;
/** The dive: a hop, and then down faster than anything falls. */
const HOP = 7;
const FALL = 58;
/** Seconds: by now it is far under the water, and nothing of the dive is left to draw. */
const DIVE = 0.8;
const LOST_FOR = 3000;

/** Seconds: pressed down in the ring first, and then on its way for this long. */
const CROUCH = 0.12;
const FLIGHT = 0.9;
/** How far it flies over the straight way there, in radii. */
const ARCH = 0.55;
/** The ring drops under the water this fast, in radii of the robot. */
const SINK = 26;
/** Seconds to get from where the hero was expected to where it is. */
const JOIN = 0.24;
/** Seconds: by now the ring is under water, and the robot clear of it. */
const CLEAR = 0.4;
/** Nothing is cut off by a waterline this far down. */
const NO_LINE = 1000;

const ease = (value: number) => {
  const held = Math.min(1, Math.max(0, value));
  return held * held * (3 - 2 * held);
};
const mix = (from: number, to: number, share: number) =>
  from + (to - from) * share;

/**
 * Where the hero is going to be, in pixels: the stage of orbit.css, and the wheel's share of it.
 * The carousel says so itself once it is there, and what is off by then is made up for (JOIN).
 */
const expectHero = (): Pick<Stand, "size" | "x" | "y"> => {
  const { innerHeight, innerWidth } = window;
  const rem = Number(
    getComputedStyle(document.documentElement).fontSize.replace("px", "")
  );
  const large = innerWidth >= 64 * rem;
  const sideways = !large && innerWidth > innerHeight && innerHeight < 34 * rem;
  const width = sideways ? innerWidth / 2 : innerWidth;
  const top = (large ? 3.75 : 4.9) * rem;
  const bottom = innerHeight - (large ? 17.25 : 19.1) * rem;
  const [from, to] = sideways ? [3 * rem, innerHeight] : [top, bottom];
  const height = Math.max(8.5 * rem, to - from);
  return {
    size: heroIn(width, height),
    x: width / 2,
    y: from + height / 2,
  };
};

export interface Buddy {
  /** Head first into the water, and it does not come back up. */
  dive: () => void;
  /** Takes its canvas along. Does nothing once it has launched: it is no longer the page's. */
  dispose: () => void;
  /** Out of the ring and up to where the carousel has its hero. Undefined if it cannot. */
  launch: () => Guest | undefined;
  /** Something happened beside it. */
  nudge: () => void;
}

/** A lifebuoy: a smooth ring, bands with a hard edge around it, and a rope from band to band. */
const makeRing = () => {
  const { band, bands, radius, rope, slack, tube } = RING;
  const group = new Group();
  // Seen from a little above.
  group.rotation.x = -Math.PI / 2 + 0.36;
  group.add(
    new Mesh(new TorusGeometry(radius, tube, 40, 144), glaze("#fff6e6"))
  );
  const coral = glaze("#ff5533");
  const wrap = new TorusGeometry(radius, tube * 1.045, 40, 32, band);
  for (let index = 0; index < bands; index += 1) {
    const mesh = new Mesh(wrap, coral);
    mesh.rotation.z = ((index + 0.5) / bands) * Math.PI * 2 - band / 2;
    group.add(mesh);
  }
  const points = Array.from({ length: bands * 12 }, (_, index) => {
    const angle = (index / (bands * 12)) * Math.PI * 2;
    // Tight on the middle of each band, and loose halfway to the next.
    const loose = Math.cos((angle * bands) / 2) ** 2;
    const reach = radius + tube * 1.05 + loose * slack;
    return new Vector3(Math.cos(angle) * reach, Math.sin(angle) * reach, 0);
  });
  group.add(
    new Mesh(
      new TubeGeometry(new CatmullRomCurve3(points, true), 192, rope, 10, true),
      glaze("#18214a")
    )
  );
  // The sea in the middle of it: without this, the page behind shows through.
  group.add(new Mesh(new CircleGeometry(radius, 64), flat("#1c30c0")));
  return group;
};

const build = (
  renderer: WebGLRenderer,
  { onFailed, still }: { onFailed: () => void; still: boolean }
): Buddy => {
  const canvas = renderer.domElement;
  if (isSoftware(renderer)) {
    reportStart("low");
  }
  let quality = getQuality();
  const monitor = createMonitor(stepDown);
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

  const robot = createModel("ai");
  const robotJelly = makeJelly(robot.group);
  const ring = new Group();
  ring.add(makeRing());
  const ringJelly = makeJelly(ring);
  scene.add(ring, robot.group);
  const coatRing = coatOf(ring);
  /** The ring is glazed as the robot is, and most of what is drawn. */
  const coat = (on: boolean) => {
    robot.setClearcoat(on);
    coatRing(on);
  };

  const rise = new Spring(still ? 1 : 0, 70, 8);
  rise.target = 1;
  const hop = new Spring(0, 170, 11);
  const squash = new Spring(1, 260, 9);
  const twist = new Spring(0, 150, 6.5);
  const tiltX = new Spring(0, 60, 10);
  const tiltY = new Spring(0, 60, 10);
  const side = new Spring(0, 90, 7);
  /** The ring goes after the robot, and swings on for longer. */
  const roll = new Spring(0, 70, 4);
  const springs = [rise, hop, squash, twist, tiltX, tiltY, side, roll];

  /** All that is under it is cut off, once the canvas lies over the page's own sea. */
  const line = new Plane(new Vector3(0, 1, 0), NO_LINE);
  renderer.clippingPlanes = [line];
  /** The place in the water, which moves on the canvas as that grows over the window. */
  const spot = { water: WATER_Y, x: 0 };
  /** Seconds since the launch, and since it was told where to stand. */
  let launched: number | undefined;
  let joined = 0;
  /** Where the hero is expected. */
  let goal = expectHero();
  let stand: Stand | undefined;

  let radius = LARGEST;
  let width = 0;
  let height = 0;
  let unit = 1;
  let time = 0;
  let energy = 0;
  /** From 1 to nothing where things are to stop moving by themselves. Nothing was seen yet. */
  let life = quality.rests ? 0 : 1;
  let held = false;
  /** Seconds since the dive began. */
  let dived: number | undefined;
  let frame = 0;
  let last: number | undefined;
  /** What is to be drawn has been compiled, and there is a context to draw it with. */
  let ready = false;
  let gone = false;
  let failed = false;
  let inView = true;
  let outdated = false;
  let lost: number | undefined;
  /** Counts the compilations: one that a lost context interrupted has no say any more. */
  let compilation = 0;

  const isMoving = () =>
    held ||
    energy > 0 ||
    (dived !== undefined && dived < DIVE) ||
    launched !== undefined ||
    springs.some((spring) => spring.moves());

  const move = (seconds: number) => {
    time += seconds;
    energy = Math.max(0, energy - seconds / 1.4);
    if (quality.rests) {
      life = Math.max(0, life - seconds);
    }
    if (dived !== undefined) {
      dived += seconds;
    }
    if (launched !== undefined) {
      launched += seconds;
      if (launched > CLEAR) {
        ring.visible = false;
        line.constant = NO_LINE;
      }
      if (stand && launched > CROUCH + FLIGHT) {
        joined += seconds;
      }
    }
    roll.target = side.value * -0.12;
    for (const spring of springs) {
      if (still) {
        spring.jump(spring.target);
        continue;
      }
      const steps = Math.max(4, Math.ceil(seconds * STEPS_PER_SECOND));
      for (let index = 0; index < steps; index += 1) {
        spring.step(seconds / steps);
      }
    }
  };

  const across = (px: number) => (px - width / 2) * unit;
  const up = (px: number) => (height / 2 - px) * unit;

  /**
   * Where the hero is, in the units here. The carousel says where it is seen (guest.ts): that
   * far in front of the page, it is smaller than it looks and closer to the middle.
   */
  const placeOf = ({ size, x, y, z }: Stand) => {
    const depth = z * unit;
    const share = (DISTANCE - depth) / DISTANCE;
    return {
      size: size * unit * share,
      x: across(x) * share,
      y: up(y) * share,
      z: depth,
    };
  };

  /**
   * On its way to be the hero: from where it floats, over an arch and once around, to where the
   * hero is expected, and on to where that is. Returns its size, and how much it still moves by
   * itself.
   */
  const fly = () => {
    if (launched === undefined) {
      return { own: 1, size: radius };
    }
    const { group } = robot;
    const share = ease((launched - CROUCH) / FLIGHT);
    const joining = stand ? ease(joined / JOIN) : 0;
    const expected = {
      size: goal.size * unit,
      x: across(goal.x),
      y: up(goal.y),
      z: 0,
    };
    const end = stand ? placeOf(stand) : expected;
    const size = mix(mix(radius, expected.size, share), end.size, joining);
    const { x: turnX, y: turnY, z: turnZ } = group.rotation;
    const [endX, endY, endZ] = stand?.turn ?? [turnX, turnY, turnZ];
    const wobble = mix(squash.value, 1, joining);
    group.position.set(
      mix(mix(group.position.x, expected.x, share), end.x, joining),
      mix(
        mix(group.position.y, expected.y, share) +
          Math.sin(share * Math.PI) * ARCH * radius,
        end.y,
        joining
      ),
      mix(share * 0.4 * size, end.z, joining)
    );
    const wide = size / Math.sqrt(Math.max(0.3, wobble));
    group.scale.set(wide, size * wobble, wide);
    group.rotation.set(
      mix(turnX, endX, joining),
      mix(turnY, endY, joining) + share * Math.PI * 2,
      mix(turnZ, endZ, joining)
    );
    return { own: 1 - joining, size };
  };

  const pose = () => {
    const alive = still ? 0 : ease(life);
    const bob = Math.sin(time * 1.3) * alive;
    const x = spot.x + side.value * radius;
    const water = spot.water - (1 - rise.value) * radius * 3;
    const level = water + (0.44 + bob * 0.035) * radius;

    const sunk = launched === undefined ? 0 : SINK * launched * launched;
    ring.position.set(x, level - (sunk / 2) * radius, 0);
    ring.rotation.z = roll.value + Math.sin(time * 1.3 - 0.6) * 0.05 * alive;
    ring.rotation.y = Math.sin(time * 0.4) * 0.3 * alive;
    // Pressed down by the robot, and let go of when that jumps out.
    const press = Math.min(0, hop.value) * 0.3;
    ring.scale.set(
      radius * (1 - press),
      radius * (1 + press) * squash.value ** 0.4,
      radius * (1 - press)
    );
    ringJelly.centre.value.copy(ring.position);
    ringJelly.size.value = radius;
    ringJelly.bend.value = side.velocity * -0.03;

    const under =
      dived === undefined ? 0 : HOP * dived - (FALL * dived * dived) / 2;
    const { group } = robot;
    group.position.set(
      spot.x + side.value * radius * 1.06,
      level + (0.42 + hop.value * 0.5) * radius + under,
      0
    );
    const wide = 1 / Math.sqrt(Math.max(0.3, squash.value));
    group.scale.set(radius * wide, radius * squash.value, radius * wide);
    const pitch = dived === undefined ? 0 : Math.min(2.4, dived * dived * 9);
    group.rotation.set(
      0.06 + tiltX.value + pitch,
      tiltY.value + Math.sin(time * 0.55) * 0.2 * alive,
      roll.value * 0.7 + bob * 0.04
    );
    const share = fly();
    robotJelly.centre.value.copy(group.position);
    robotJelly.size.value = share.size;
    robotJelly.bend.value = Math.max(
      -0.4,
      Math.min(0.4, side.velocity * -0.07)
    );
    robotJelly.twist.value = twist.value * share.own;
    robotJelly.wave.value = energy * energy * 0.09 * share.own;
    robotJelly.phase.value = time * 22;
    robot.animate?.(time, energy);
  };

  const draw = (seconds: number) => {
    move(seconds);
    pose();
    renderer.render(scene, camera);
  };

  const wake = () => {
    if (frame === 0 && ready && inView && !gone) {
      frame = requestAnimationFrame(run);
    }
  };
  const pause = () => {
    cancelAnimationFrame(frame);
    frame = 0;
    last = undefined;
    monitor.pause();
  };
  /** It cannot be drawn, or not any more: nothing further is, and it is told once. */
  const fail = () => {
    if (gone || failed) {
      return;
    }
    failed = true;
    ready = false;
    pause();
    if (launched === undefined) {
      onFailed();
    } else {
      dismissGuest();
    }
  };
  // Three reports a shader that does not link here, and nowhere else: `compileAsync` resolves
  // all the same.
  renderer.debug.onShaderError = (gl, program) => {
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

  const layOut = () => {
    ({ clientHeight: height, clientWidth: width } = canvas);
    if (width === 0 || height === 0) {
      return;
    }
    const ratio = Math.min(
      window.devicePixelRatio,
      quality.maxRatio,
      Math.sqrt(quality.maxPixels / (width * height))
    );
    renderer.setDrawingBufferSize(width, height, ratio);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    unit = HEIGHT / height;
    if (launched === undefined) {
      radius = Math.min(LARGEST, (HEIGHT / 2) * (camera.aspect / REACH));
    } else {
      goal = expectHero();
    }
    if (ready) {
      monitor.hold();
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
    coat(quality.clearcoat);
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
    const moving = isMoving();
    if (
      last !== undefined &&
      now - last < IDLE_MS &&
      !moving &&
      !monitor.needsRest()
    ) {
      wake();
      return;
    }
    const seconds = last === undefined ? 1 / 60 : (now - last) / 1000;
    last = now;
    if (judged && getTier() !== "low" && !monitor.frame(now, moving)) {
      wake();
      return;
    }
    draw(Math.min(seconds, quality.longestFrame));
    if (
      still ||
      (quality.rests &&
        life === 0 &&
        !moving &&
        springs.every((spring) => spring.settled()))
    ) {
      pause();
    } else {
      wake();
    }
  };

  /**
   * Has the device show what it can do, before any of it is seen. There is less to draw here
   * than in the carousel: what is slow even so is told, and what is quick is asked again there.
   */
  const tryOut = () => {
    rise.jump(1);
    const tier = audition(
      timeDraw(renderer, () => {
        draw(0);
      })
    );
    if (!still) {
      rise.jump(0);
      rise.target = 1;
    }
    // What follows may have to compile first, and this would show until then.
    renderer.clear();
    if (tier !== "high") {
      reportStart(tier);
    }
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  if (!still) {
    // Wherever the mouse is on the page, it looks there.
    window.addEventListener(
      "pointermove",
      (event) => {
        if (
          event.pointerType !== "mouse" ||
          quality.rests ||
          launched !== undefined
        ) {
          return;
        }
        tiltY.target = (event.clientX / window.innerWidth - 0.45) * 1.1;
        tiltX.target = (event.clientY / window.innerHeight - 0.5) * 0.5;
        wake();
      },
      { passive: true, signal }
    );
  }
  const cheer = () => {
    squash.velocity = -9;
    hop.velocity = 5;
    twist.velocity = 13;
    roll.velocity += 1.6;
    energy = 1;
    wake();
  };
  const letGo = () => {
    held = false;
    side.target = 0;
    wake();
  };
  const stopGestures = listen(canvas, {
    onDrag: (moved) => {
      // The further it is pulled, the harder it gets.
      side.target = Math.tanh((moved * unit) / radius) * 0.7;
      wake();
    },
    onDrop: letGo,
    onGrab: () => {
      held = true;
    },
    onHover: () => {
      // It follows the mouse all over the page, not only here.
    },
    onStep: (way) => {
      side.velocity += way * 3;
      wake();
    },
    onTap: () => {
      letGo();
      if (!still && dived === undefined) {
        cheer();
      }
    },
  });
  canvas.addEventListener(
    "webglcontextlost",
    () => {
      // On its way there is no waiting for it: the carousel shows its hero instead.
      if (launched !== undefined) {
        fail();
        return;
      }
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
      wake();
    } else {
      pause();
    }
  });
  views.observe(canvas);
  const resizes = new ResizeObserver(layOut);
  resizes.observe(canvas);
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
      layOut();
    }
  };
  const begin = async () => {
    if (!(await compile())) {
      return;
    }
    if (isSuspect()) {
      tryOut();
    }
    if (outdated) {
      await adapt();
    } else {
      layOut();
    }
  };
  coat(quality.clearcoat);
  layOut();
  void attempt(begin);

  /** Takes it all down, the canvas too: that was made for this, wherever it is by now. */
  const end = () => {
    gone = true;
    canvas.remove();
    pause();
    window.clearTimeout(lost);
    listeners.abort();
    stopGestures();
    stopTier();
    views.disconnect();
    resizes.disconnect();
    scene.traverse((part) => {
      if (part instanceof Mesh) {
        const parts: unknown[] = [part.geometry, part.material].flat();
        for (const resource of parts) {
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
    // Browsers allow only a few contexts, and the carousel is about to ask for one.
    renderer.forceContextLoss();
  };

  /** Has the canvas fill the window, over both pages, without anything on it being seen to move. */
  const spread = () => {
    const before = canvas.getBoundingClientRect();
    const scale = before.height / window.innerHeight;
    const pixel = HEIGHT / window.innerHeight;
    spot.x = (before.left + before.width / 2 - window.innerWidth / 2) * pixel;
    spot.water =
      (window.innerHeight / 2 - before.top - before.height / 2) * pixel +
      WATER_Y * scale;
    radius *= scale;
    // Through the camera, so that it is straight in the picture whatever is in front.
    line.normal.set(0, DISTANCE, spot.water).normalize();
    line.constant = -line.normal.y * spot.water;
    canvas.className = "home-guest";
    document.body.append(canvas);
    layOut();
  };

  return {
    dispose: () => {
      if (launched === undefined) {
        end();
      }
    },
    launch: () => {
      let guest: Guest | undefined;
      if (!still && ready && dived === undefined && launched === undefined) {
        launched = 0;
        side.target = 0;
        tiltX.target = 0;
        tiltY.target = 0;
        squash.velocity = -8;
        energy = 0.7;
        spread();
        guest = {
          clock: () => time,
          follow: (next) => {
            stand = next;
            return joined >= JOIN;
          },
          id: "ai",
          leave: end,
        };
      }
      return guest;
    },
    dive: () => {
      if (dived === undefined && !still) {
        squash.velocity = -7;
        roll.velocity += 4;
        energy = 0.6;
        dived = 0;
        wake();
      }
    },
    nudge: () => {
      if (!still && dived === undefined) {
        hop.velocity += 1.6;
        twist.velocity += 4;
        roll.velocity += 1;
        wake();
      }
    },
  };
};

/**
 * Puts the robot in `host`, on a canvas of its own: React knows nothing of it, so it can be taken
 * out of the page and over the next one. Throws where the browser has no WebGL.
 */
export const createBuddy = ({
  host,
  ...options
}: {
  host: HTMLElement;
  /** It cannot be drawn any more. */
  onFailed: () => void;
  still: boolean;
}): Buddy => {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    powerPreference: "high-performance",
  });
  const canvas = renderer.domElement;
  canvas.className = "home-buddy";
  canvas.ariaHidden = "true";
  host.append(canvas);
  try {
    return build(renderer, options);
  } catch (error) {
    canvas.remove();
    renderer.dispose();
    throw error;
  }
};
