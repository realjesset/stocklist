import {
  BufferGeometry,
  CanvasTexture,
  Color,
  DirectionalLight,
  ExtrudeGeometry,
  Group,
  HemisphereLight,
  Material,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PMREMGenerator,
  Path,
  PerspectiveCamera,
  PlaneGeometry,
  Scene,
  Shape,
  ShapeGeometry,
  Timer,
  WebGLRenderer,
} from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import type { Mode } from "@/lib/theme/store";

import { createConfetti } from "./confetti";
import { Spring, makeJelly } from "./jelly";
import { TILE, lookOf } from "./looks";
import { createModel } from "./models";

/*
 * The carousel. The categories sit on tiles around a big wheel whose middle is below the page.
 * The one at the top leaves its tile, grows and becomes the hero. Everything is placed from one
 * number, `position`: how far the wheel has turned, in categories. It has no first or last.
 *
 * The page is `HEIGHT` units high in here. Sizes are in shares of the hero's radius, which
 * follows from the room that the page leaves for it.
 */

const HEIGHT = 10;
const FIELD = 28;
const DISTANCE = HEIGHT / 2 / Math.tan((FIELD * Math.PI) / 360);
/** Radius of the wheel. */
const WHEEL = 5;
/** How far the arc's top is above the middle of the hero. */
const ARC_LIFT = 0.34;
const SMALL = 0.4;
const LOBES = 12;
/** The furthest that anything is worked out in one go: a page that was asleep wakes up calmly. */
const LONGEST_FRAME = 1 / 30;
const STEPS = 4;
/** Less than this between press and release, in pixels, is a tap. */
const TAP = 8;

export interface OrbitScene {
  dispose: () => void;
  /** Turns to the category, the short way round. */
  goTo: (index: number) => void;
  /** Turns by a number of categories. */
  move: (by: number) => void;
  setMode: (mode: Mode) => void;
  setPicked: (picked: ReadonlySet<string>) => void;
}

export interface OrbitOptions {
  canvas: HTMLCanvasElement;
  ids: readonly string[];
  mode: Mode;
  /** Another category is in front, or about to be. `way` is 1 if the wheel turns to the next. */
  onFront: (index: number, way: number) => void;
  /** How fast the wheel turns, in categories per second. Called when that changes. */
  onSpeed: (speed: number) => void;
  /** The one in front was tapped. */
  onTap: () => void;
  picked: ReadonlySet<string>;
  /** The element that the hero is to fill. */
  stage: HTMLElement;
  start: number;
  /** Nothing moves by itself, and changes are there at once. */
  still: boolean;
}

const smooth = (value: number) => {
  const held = Math.min(1, Math.max(0, value));
  return held * held * (3 - 2 * held);
};

const mix = (from: number, to: number, share: number) =>
  from + (to - from) * share;

/** Draws the flower's outline into a path. */
const outline = <T extends Path>(shape: T, size = 1): T => {
  const points = LOBES * 16;
  for (let index = 0; index <= points; index += 1) {
    const angle = (index / points) * Math.PI * 2;
    // Round lobes with tight creases between them.
    const radius =
      size * (0.88 + 0.12 * Math.abs(Math.cos((angle * LOBES) / 2)) ** 0.8);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (index === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  return shape;
};

/** A square with big round corners, soft at the edge. */
const tileGeometry = () => {
  const half = 1.12;
  const corner = 0.52;
  const shape = new Shape();
  shape.moveTo(-half + corner, -half);
  shape.lineTo(half - corner, -half);
  shape.quadraticCurveTo(half, -half, half, -half + corner);
  shape.lineTo(half, half - corner);
  shape.quadraticCurveTo(half, half, half - corner, half);
  shape.lineTo(-half + corner, half);
  shape.quadraticCurveTo(-half, half, -half, half - corner);
  shape.lineTo(-half, -half + corner);
  shape.quadraticCurveTo(-half, -half, -half + corner, -half);
  return new ExtrudeGeometry(shape, {
    bevelSegments: 5,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    curveSegments: 14,
    depth: 0.12,
  });
};

const tick = () => {
  const shape = new Shape();
  shape.moveTo(-0.5, 0.02);
  shape.lineTo(-0.3, 0.22);
  shape.lineTo(-0.1, 0.02);
  shape.lineTo(0.32, 0.44);
  shape.lineTo(0.52, 0.24);
  shape.lineTo(-0.1, -0.38);
  shape.closePath();
  return new ShapeGeometry(shape);
};

/** A soft round shadow. Null where there is no canvas to draw it on. */
const shadowTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgb(0 0 0 / 0.55)");
  gradient.addColorStop(0.5, "rgb(0 0 0 / 0.2)");
  gradient.addColorStop(1, "rgb(0 0 0 / 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
};

/** A colour that no light changes: it is the same as in the page's styles. */
const flat = (color: string) =>
  new MeshBasicMaterial({ color, toneMapped: false, transparent: true });

/** Throws where the browser has no WebGL. */
export const createOrbit = ({
  canvas,
  ids,
  mode: firstMode,
  onFront,
  onSpeed,
  onTap,
  picked: firstPicked,
  stage,
  start,
  still,
}: OrbitOptions): OrbitScene => {
  const renderer = new WebGLRenderer({
    alpha: true,
    antialias: true,
    canvas,
    powerPreference: "high-performance",
  });
  renderer.toneMapping = NeutralToneMapping;
  const scene = new Scene();
  const camera = new PerspectiveCamera(FIELD, 1, 1, 60);
  camera.position.z = DISTANCE;

  const room = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const surroundings = generator.fromScene(room, 0.03);
  scene.environment = surroundings.texture;
  scene.environmentIntensity = 0.75;
  generator.dispose();
  room.dispose();
  const sun = new DirectionalLight("#fff4e2", 2.1);
  sun.position.set(-5, 8, 9);
  scene.add(sun, new HemisphereLight("#ffffff", "#c9b8a0", 0.5));

  let mode = firstMode;
  let picked = firstPicked;

  const flowerShape = new ShapeGeometry(outline(new Shape()));
  const ring = outline(new Shape());
  ring.holes.push(outline(new Path(), 0.88));
  const tickShape = tick();
  const tileShape = tileGeometry();

  // Behind everything: the flower, and the ring that a pick sends out from under it.
  const discMaterial = flat("#fff");
  const waveMaterial = flat("#fff");
  const disc = new Mesh(flowerShape, discMaterial);
  const wave = new Mesh(new ShapeGeometry(ring), waveMaterial);
  const texture = shadowTexture();
  const shadow = new Mesh(
    new PlaneGeometry(2, 2),
    new MeshBasicMaterial({
      depthWrite: false,
      map: texture,
      transparent: true,
    })
  );
  // Drawn in this order whatever their depth: they are flat and lie close together.
  wave.renderOrder = -3;
  disc.renderOrder = -2;
  shadow.renderOrder = -1;
  for (const mesh of [wave, disc]) {
    mesh.material.depthWrite = false;
  }
  shadow.visible = texture !== null;
  scene.add(wave, disc, shadow);

  const items = ids.map((id) => {
    const model = createModel(id);
    const jelly = makeJelly(model.group);
    const tile = new Group();
    const face = new MeshStandardMaterial({ color: TILE, roughness: 0.55 });
    tile.add(new Mesh(tileShape, face));
    const badge = new Group();
    const badgeMaterial = flat("#fff");
    const tickMaterial = flat("#fff");
    const back = new Mesh(flowerShape, badgeMaterial);
    const mark = new Mesh(tickShape, tickMaterial);
    mark.position.z = 0.02;
    badge.add(back, mark);
    badge.position.set(1.02, 1.02, 0.5);
    tile.add(badge);
    scene.add(tile, model.group);
    return {
      badge,
      badgeMaterial,
      badgeSize: new Spring(firstPicked.has(id) ? 0.46 : 0, 320, 14),
      /** Runs from 1 to nothing after a pick. */
      energy: 0,
      face,
      hop: new Spring(0, 170, 11),
      id,
      jelly,
      model,
      /** Runs from 1 to nothing after an unpick. */
      refusal: 0,
      squash: new Spring(1, 260, 9),
      tickMaterial,
      tile,
      twist: new Spring(0, 150, 6.5),
    };
  });
  const confetti = createConfetti(scene);

  const position = new Spring(start, 130, 15);
  const discSize = new Spring(still ? 1 : 0, 110, 9);
  const entrance = new Spring(still ? 1 : 0, 60, 10);
  entrance.target = 1;
  const tiltX = new Spring(0, 60, 10);
  const tiltY = new Spring(0, 60, 10);
  const discColor = new Color();
  const timer = new Timer();

  let front = start;
  let time = 0;
  let turned = 0;
  let waveAge = 1;
  let frame = 0;
  let ready = false;
  let gone = false;
  let told = 0;

  // The room on the page, in units.
  let radius = 1;
  let middleX = 0;
  let middleY = 0;
  let step = 0.36;
  let unit = 1;

  const wrap = (index: number) =>
    ((index % ids.length) + ids.length) % ids.length;

  /** How far a category is from the front, the short way round. */
  const offsetOf = (index: number) => {
    const half = ids.length / 2;
    return wrap(index - position.value + half) - half;
  };

  const colorize = () => {
    for (const { badgeMaterial, face, id, tickMaterial } of items) {
      const look = lookOf(id, mode);
      face.color.set(picked.has(id) ? look.disc : TILE);
      badgeMaterial.color.set(look.pop);
      tickMaterial.color.set(look.onPop);
    }
  };

  const heroLook = () => lookOf(ids[front] ?? "", mode);

  const draw = (seconds: number) => {
    const part = seconds / STEPS;
    const settle = (spring: Spring) => {
      if (still) {
        spring.jump(spring.target);
        return;
      }
      for (let index = 0; index < STEPS; index += 1) {
        spring.step(part);
      }
    };
    time += seconds;
    const chosen = picked.has(ids[front] ?? "");
    discSize.target = chosen ? 1.14 : 0.98;
    for (const spring of [position, discSize, entrance, tiltX, tiltY]) {
      settle(spring);
    }
    const speed = Math.round(position.velocity * 5) / 5;
    if (speed !== told) {
      told = speed;
      onSpeed(speed);
    }

    const share = 1 - Math.exp(-seconds * 9);
    discColor.set(heroLook().disc);
    if (still) {
      discMaterial.color.copy(discColor);
    } else {
      discMaterial.color.lerp(discColor, share);
    }
    turned +=
      seconds * (chosen ? 0.32 : 0.06) + position.velocity * seconds * 0.35;
    disc.rotation.z = -turned;
    disc.position.set(middleX, middleY, -radius * 1.2);
    disc.scale.setScalar(Math.max(0.001, radius * 1.32 * discSize.value));

    waveAge += seconds * 1.5;
    wave.visible = waveAge < 1;
    wave.position.copy(disc.position);
    wave.rotation.z = turned * 2;
    wave.scale.setScalar(radius * (1.2 + (1 - (1 - waveAge) ** 3) * 4.2));
    waveMaterial.opacity = Math.min(1, Math.max(0, 1 - waveAge) * 1.6);

    let shade = 0;
    for (const [index, item] of items.entries()) {
      const { badge, badgeSize, hop, jelly, model, squash, tile, twist } = item;
      const offset = offsetOf(index);
      const away = Math.abs(offset);
      const near = smooth(1 - away);
      badgeSize.target = picked.has(item.id) ? 0.46 : 0;
      for (const spring of [badgeSize, hop, squash, twist]) {
        settle(spring);
      }
      item.energy = Math.max(0, item.energy - seconds / 1.4);
      item.refusal = Math.max(0, item.refusal - seconds / 0.75);

      const angle = offset * step;
      const shown = Math.abs(angle) < 1.5 && away < ids.length / 2 - 0.05;
      tile.visible = shown;
      model.group.visible = shown;
      if (!shown) {
        continue;
      }

      // On the wheel. At the entrance it rises from below the page, the outer ones last.
      const sunk = (1 - entrance.value) * (2.5 + away * 1.4);
      const arcX = middleX + Math.sin(angle) * WHEEL * radius;
      const arcY =
        middleY + ((Math.cos(angle) - 1) * WHEEL + ARC_LIFT - sunk) * radius;
      const small = SMALL * radius;
      const bob = still ? 0 : Math.sin(time * 1.3 + index * 1.7);

      // The tile lets go of the object as that comes to the front.
      const held = 1 - smooth((near - 0.25) / 0.6);
      tile.position.set(arcX, arcY + bob * 0.03 * radius, -radius * 0.75);
      tile.rotation.set(0, 0, -angle + bob * 0.025);
      tile.scale.setScalar(Math.max(0.001, small * held));
      badge.scale.setScalar(Math.max(0.001, badgeSize.value));
      // Upright, however far its tile leans.
      badge.rotation.z =
        angle + (still ? 0 : Math.sin(time * 0.9 + index) * 0.15);

      const size = mix(small * 0.92, radius, near);
      const lift = (hop.value + bob * 0.035 * near) * radius;
      const { group } = model;
      group.position.set(
        mix(arcX, middleX, near),
        mix(arcY, middleY, near) + lift,
        mix(-radius * 0.45, radius * 0.4, near)
      );
      const wide = 1 / Math.sqrt(Math.max(0.3, squash.value));
      group.scale.set(size * wide, size * squash.value, size * wide);
      // A whole turn on the way to the front, and a shake of the head when it is dropped.
      const turn = Math.sign(offset) * smooth(away) * Math.PI * 2;
      const shake =
        Math.sin(item.refusal * 26) * item.refusal * item.refusal * 0.6;
      group.rotation.set(
        0.1 + tiltX.value * near,
        turn +
          shake +
          (tiltY.value + (still ? -0.25 : Math.sin(time * 0.55) * 0.28)) * near,
        -angle * (1 - near) + bob * 0.03
      );

      jelly.centre.value.copy(group.position);
      jelly.size.value = size;
      jelly.bend.value = still
        ? 0
        : Math.max(-0.4, Math.min(0.4, position.velocity * 0.055));
      jelly.twist.value = twist.value;
      jelly.wave.value = item.energy * item.energy * 0.11;
      jelly.phase.value = time * 22;
      model.animate?.(still ? 0 : time, item.energy);
      shade = Math.max(shade, near * (1 - Math.min(0.7, hop.value)));
    }
    shadow.position.set(middleX, middleY - radius * 1.06, -radius * 0.5);
    shadow.scale.set(radius * 0.85 * shade, radius * 0.14 * shade, 1);

    confetti.step(seconds);
    renderer.render(scene, camera);
  };

  // A device that cannot keep up draws fewer pixels, not fewer frames.
  let ratio = Math.min(window.devicePixelRatio, 2);
  let slow = 0;
  let measured = 0;

  const measure = (seconds: number) => {
    measured += 1;
    slow += seconds > 1 / 40 ? 1 : 0;
    if (measured < 60) {
      return;
    }
    if (slow > 30 && ratio > 1) {
      ratio = Math.max(1, ratio - 0.5);
      renderer.setPixelRatio(ratio);
    }
    measured = 0;
    slow = 0;
  };

  const run = () => {
    frame = 0;
    if (gone || !ready) {
      return;
    }
    timer.update();
    const seconds = timer.getDelta();
    draw(Math.min(seconds, LONGEST_FRAME));
    if (!still) {
      measure(seconds);
      frame = requestAnimationFrame(run);
    }
  };

  /** Asks for a frame. While things move by themselves, there is always one coming. */
  const wake = () => {
    if (frame === 0) {
      frame = requestAnimationFrame(run);
    }
  };

  const announce = () => {
    const next = wrap(Math.round(position.target));
    if (next !== front) {
      front = next;
      onFront(next, position.target < position.value ? -1 : 1);
    }
    wake();
  };

  const layOut = () => {
    const page = canvas.getBoundingClientRect();
    const box = stage.getBoundingClientRect();
    if (page.height === 0 || box.height === 0) {
      return;
    }
    renderer.setPixelRatio(ratio);
    renderer.setSize(page.width, page.height, false);
    camera.aspect = page.width / page.height;
    camera.updateProjectionMatrix();
    unit = HEIGHT / page.height;
    // The flower is wider than the hero, and grows when it is picked.
    radius = Math.min(box.height * 0.345, box.width * 0.31) * unit;
    middleX = (box.left + box.width / 2 - page.left - page.width / 2) * unit;
    middleY = (page.top + page.height / 2 - box.top - box.height / 2) * unit;
    // On a narrow page the ones beside it look in from the edges.
    const beside = Math.min(1.95, ((box.width / 2) * unit * 0.97) / radius);
    step = Math.asin(beside / WHEEL);
    wake();
  };

  let press:
    | {
        at: number;
        from: number;
        id: number;
        moved: number;
        speed: number;
        x: number;
      }
    | undefined;
  /** How many pixels turn the wheel by one. */
  const pitch = () => (Math.sin(step) * WHEEL * radius) / unit;

  const release = () => {
    press = undefined;
    position.stiffness = 130;
    position.damping = 15;
    canvas.style.cursor = "";
  };

  const tapAt = (event: PointerEvent) => {
    const page = canvas.getBoundingClientRect();
    const x = (event.clientX - page.left - page.width / 2) * unit - middleX;
    const y = (page.top + page.height / 2 - event.clientY) * unit - middleY;
    if (Math.hypot(x, y) < radius * 1.15) {
      onTap();
      return;
    }
    for (const index of items.keys()) {
      const offset = offsetOf(index);
      const angle = offset * step;
      const besideX = Math.sin(angle) * WHEEL * radius;
      const besideY = ((Math.cos(angle) - 1) * WHEEL + ARC_LIFT) * radius;
      if (
        Math.abs(angle) < 1.5 &&
        Math.hypot(x - besideX, y - besideY) < SMALL * radius * 1.6
      ) {
        position.target = Math.round(position.target + offset);
        announce();
        return;
      }
    }
  };

  const listeners = new AbortController();
  const { signal } = listeners;
  canvas.addEventListener(
    "pointerdown",
    (event) => {
      if (press || event.button !== 0) {
        return;
      }
      canvas.setPointerCapture(event.pointerId);
      press = {
        at: event.timeStamp,
        from: position.value,
        id: event.pointerId,
        moved: 0,
        speed: 0,
        x: event.clientX,
      };
    },
    { signal }
  );
  canvas.addEventListener(
    "pointermove",
    (event) => {
      if (event.pointerType === "mouse" && !still) {
        const page = canvas.getBoundingClientRect();
        tiltY.target = ((event.clientX - page.left) / page.width - 0.5) * 0.9;
        tiltX.target = ((event.clientY - page.top) / page.height - 0.5) * 0.5;
      }
      if (event.pointerId !== press?.id) {
        return;
      }
      const moved = event.clientX - press.x;
      if (Math.abs(moved) < TAP && Math.abs(press.moved) < TAP) {
        return;
      }
      const passed = Math.max(1, event.timeStamp - press.at);
      press.speed = mix(press.speed, (moved - press.moved) / passed, 0.5);
      press.at = event.timeStamp;
      press.moved = moved;
      // Stiffer, to stay under the finger.
      position.stiffness = 700;
      position.damping = 44;
      canvas.style.cursor = "grabbing";
      position.target = press.from - moved / pitch();
      announce();
    },
    { signal }
  );
  canvas.addEventListener(
    "pointerup",
    (event) => {
      if (event.pointerId !== press?.id) {
        return;
      }
      const { at, moved, speed } = press;
      release();
      if (Math.abs(moved) < TAP) {
        tapAt(event);
        return;
      }
      // Carried on by the throw, if the finger was still moving when it let go.
      const thrown = event.timeStamp - at < 80 ? (speed * 170) / pitch() : 0;
      position.target = Math.round(
        position.target - Math.max(-2, Math.min(2, thrown))
      );
      announce();
    },
    { signal }
  );
  canvas.addEventListener(
    "pointercancel",
    () => {
      release();
      position.target = Math.round(position.target);
      announce();
    },
    { signal }
  );

  // A trackpad's sideways scroll. One push is a step, however long it runs on.
  let scrolled = 0;
  let scrolledAt = 0;
  canvas.addEventListener(
    "wheel",
    (event) => {
      if (Math.abs(event.deltaX) <= Math.abs(event.deltaY)) {
        return;
      }
      event.preventDefault();
      if (event.timeStamp - scrolledAt > 180) {
        scrolled = 0;
      }
      scrolledAt = event.timeStamp;
      scrolled += event.deltaX;
      if (Math.abs(scrolled) > 90) {
        position.target = Math.round(position.target) + Math.sign(scrolled);
        scrolled = 0;
        announce();
      }
    },
    { passive: false, signal }
  );

  const resizes = new ResizeObserver(layOut);
  resizes.observe(canvas);
  resizes.observe(stage);

  colorize();
  discMaterial.color.set(heroLook().disc);
  layOut();
  const begin = async () => {
    // Compiled off the main path, so that the entrance does not stutter.
    await renderer.compileAsync(scene, camera);
    if (gone) {
      return;
    }
    ready = true;
    timer.reset();
    wake();
  };
  void begin();

  return {
    dispose: () => {
      gone = true;
      cancelAnimationFrame(frame);
      listeners.abort();
      resizes.disconnect();
      confetti.dispose();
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
      texture?.dispose();
      surroundings.dispose();
      timer.dispose();
      renderer.dispose();
    },
    goTo: (index) => {
      const at = Math.round(position.target);
      const half = ids.length / 2;
      position.target = at + (wrap(index - at + half) - half);
      announce();
    },
    move: (by) => {
      position.target = Math.round(position.target) + by;
      announce();
    },
    setMode: (next) => {
      mode = next;
      colorize();
      wake();
    },
    setPicked: (next) => {
      const before = picked;
      picked = next;
      colorize();
      wake();
      const hero = items[front];
      if (still || !hero || before.has(hero.id) === next.has(hero.id)) {
        return;
      }
      if (next.has(hero.id)) {
        // Pressed flat, then up in the air with a twist.
        hero.squash.velocity = -9;
        hero.hop.velocity = 5.5;
        hero.twist.velocity = 13;
        hero.energy = 1;
        hero.refusal = 0;
        discSize.velocity = 4;
        waveAge = 0;
        const look = heroLook();
        waveMaterial.color.set(look.pop);
        confetti.burst({ size: radius, x: middleX, y: middleY }, [
          look.pop,
          look.ink,
          TILE,
          look.disc,
        ]);
      } else {
        hero.refusal = 1;
        hero.energy = 0;
        hero.squash.velocity = 3.5;
        discSize.velocity = -4;
      }
    },
  };
};
