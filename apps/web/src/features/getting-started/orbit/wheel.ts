import type { Group, Scene, Vector3 } from "three";

import type { Quality } from "@/lib/effects/tuning";
import { Spring } from "@/lib/spring";
import type { Mode } from "@/lib/theme/store";

import { createConfetti } from "./confetti";
import {
  cheer,
  createItem,
  createShapes,
  isBusy,
  refuse,
  showPick,
} from "./item";
import type { Item } from "./item";
import { TILE, lookOf } from "./looks";
import { createShadow, createWave } from "./pieces";

/*
 * The categories sit on tiles around a big wheel whose middle is below the page. The one at the
 * top leaves its tile and grows into the hero, while the one before it shrinks back onto its own
 * and moves on. Everything is placed from one number, `position`: how far the wheel has turned,
 * in categories. It has no first or last.
 *
 * The page is `HEIGHT` units high in here. Sizes are in shares of the hero's radius, which
 * follows from the room that the page leaves for it.
 */

export const HEIGHT = 10;
export const FIELD = 28;
/** From the camera to the middle of the hero. */
export const DISTANCE = HEIGHT / 2 / Math.tan((FIELD * Math.PI) / 360);
/** Radius of the wheel. */
const WHEEL = 4;
/** How far the arc's top is above the middle of the hero. */
const ARC_LIFT = 0.2;
const SMALL = 0.31;
/** How far a tile reaches from its middle: to the end of the badge on its corner. */
const TILE_REACH = 2.2;
/** How far a model reaches at most: pressed flat, bent and rippling all at once. */
const MODEL_REACH = 2;
/** Springs are worked out in steps no longer than this, and in no fewer than `STEPS`. */
const STEPS_PER_SECOND = 120;
const STEPS = 4;
/** How hard the wheel is pulled to its place, and under a finger: stiffer, to stay there. */
const LOOSE = { damping: 15, stiffness: 130 };
const GRABBED = { damping: 44, stiffness: 700 };
/** Seconds that a throw carries on at its speed. */
const THROW = 0.17;

/** The hero's radius in the room that the page leaves for it. */
export const heroIn = (width: number, height: number) =>
  Math.min(height * 0.46, width * 0.4);

/** What the page leaves for the hero, in units from the middle of the canvas. */
export interface Room {
  /** Width over height of the canvas. */
  aspect: number;
  height: number;
  middleX: number;
  middleY: number;
  width: number;
}

const isSettled = (spring: Spring) => spring.settled();

export interface Wheel {
  /** Moves everything on by the seconds, and puts it in its place. */
  advance: (seconds: number) => void;
  /** Frees what is not a mesh of the scene. */
  dispose: () => void;
  /** Follows the finger: how far it is from where it took hold, in units. */
  drag: (moved: number) => void;
  /** Let go of after a drag, at this many units per second. */
  drop: (speed: number) => void;
  /** From 0 below the page to 1 in place. */
  entrance: Spring;
  /** Turns to the category, the short way round. */
  goTo: (index: number) => void;
  grab: () => void;
  /** The object that the wheel started with, wherever it is by now. */
  hero: () => Group | undefined;
  /** The next frame would be the same as this one. */
  isAsleep: () => boolean;
  /** Nothing moves but what does so by itself all the time, and that is slow. */
  isIdle: () => boolean;
  /**
   * Something is seen to turn or fly, or is held, other than what moves by itself all the time.
   * What can no longer be seen does not count: those frames are quick, and would make up for the
   * slow ones of the turn.
   */
  isMoving: () => boolean;
  /** The guest has gone (guest.ts): the hero is there from now on, and moves on from `clock`. */
  greet: (clock: number | undefined) => void;
  /** Turns the hero to the mouse: from -0.5 to 0.5 across the canvas. */
  lookAt: (x: number, y: number) => void;
  setMode: (mode: Mode) => void;
  setPicked: (picked: ReadonlySet<string>) => void;
  setQuality: (quality: Quality) => void;
  setRoom: (room: Room) => void;
  /** Let go of without a drag. True on the hero; on another one, it turns to that. */
  tap: (x: number, y: number) => boolean;
  /** Turns by a number of categories. */
  turn: (by: number) => void;
}

export interface WheelOptions {
  /** A guest stands in for the first hero, which is in its place at once but is not shown. */
  hosting: boolean;
  ids: readonly string[];
  mode: Mode;
  /** Another category is in front, or about to be. `way` is 1 if the wheel turns to the next. */
  onFront: (index: number, way: number) => void;
  /** How fast the wheel turns, in categories per second. Called when that changes. */
  onSpeed: (speed: number) => void;
  picked: ReadonlySet<string>;
  quality: Quality;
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

/** Puts the wheel and all that comes with it in the scene. */
export const createWheel = (
  scene: Scene,
  {
    hosting,
    ids,
    mode: firstMode,
    onFront,
    onSpeed,
    picked: firstPicked,
    quality: firstQuality,
    start,
    still,
  }: WheelOptions
): Wheel => {
  let mode = firstMode;
  let picked = firstPicked;

  // Behind everything: the ring that a pick sends out from under the hero.
  const wave = createWave();
  const shadow = createShadow();
  // Drawn in this order whatever their depth: they are flat and lie close together.
  wave.renderOrder = -2;
  shadow.renderOrder = -1;
  scene.add(wave, shadow);

  const shapes = createShapes();
  const items = ids.map((id, index) => createItem(id, index, shapes));
  for (const { model, tile } of items) {
    scene.add(tile, model.group);
  }
  const confetti = createConfetti(scene);

  const position = new Spring(start, LOOSE.stiffness, LOOSE.damping);
  const entrance = new Spring(still ? 1 : 0, 60, 10);
  entrance.target = 1;
  const tiltX = new Spring(0, 60, 10);
  const tiltY = new Spring(0, 60, 10);
  const springs = [position, entrance, tiltX, tiltY];

  let front = start;
  let hidden = hosting;
  let time = 0;
  let rests = false;
  /** From 1 to nothing where things are to stop moving by themselves. */
  let life = 1;
  /** The share of their own motion that things have now. */
  let alive = 0;
  let waveAge = 1;
  let told = 0;

  /** Where the wheel was when it was taken hold of. */
  let from: number | undefined;

  let aspect = 1;
  let radius = 1;
  let middleX = 0;
  let middleY = 0;
  /** The angle between two categories. */
  let step = 0.36;

  const wrap = (index: number) =>
    ((index % ids.length) + ids.length) % ids.length;

  /** How far a category is from the front, the short way round. */
  const offsetOf = (index: number) => {
    const half = ids.length / 2;
    return wrap(index - position.value + half) - half;
  };

  /** How many units turn the wheel by one. */
  const pitch = () => Math.sin(step) * WHEEL * radius;

  const showPicks = () => {
    for (const item of items) {
      showPick(item, picked.has(item.id), mode);
    }
  };

  const isMoving = () =>
    from !== undefined ||
    waveAge < 1 ||
    confetti.flying() ||
    position.moves() ||
    entrance.moves() ||
    items.some(isBusy);

  const isIdle = () => !isMoving() && tiltX.settled() && tiltY.settled();

  const isAsleep = () =>
    still ||
    (rests &&
      life === 0 &&
      !isMoving() &&
      springs.every(isSettled) &&
      items.every((item) => item.springs.every(isSettled)));

  /**
   * Whether something that reaches this far around the point can be in the window. What is
   * further back is drawn closer to the middle, so it goes by the far side.
   */
  const isInWindow = ({ x, y, z }: Vector3, reach: number) => {
    const edge = ((HEIGHT / 2) * (DISTANCE - z + reach)) / DISTANCE;
    return Math.abs(x) - reach < edge * aspect && Math.abs(y) - reach < edge;
  };

  const settle = (spring: Spring, seconds: number) => {
    if (still) {
      spring.jump(spring.target);
      return;
    }
    const steps = Math.max(STEPS, Math.ceil(seconds * STEPS_PER_SECOND));
    for (let index = 0; index < steps; index += 1) {
      spring.step(seconds / steps);
    }
  };

  /** Moves everything on that has a pace of its own. Where things are follows from it. */
  const move = (seconds: number) => {
    time += seconds;
    if (rests) {
      life = Math.max(0, life - seconds);
    }
    alive = still ? 0 : smooth(life);
    for (const spring of springs) {
      settle(spring, seconds);
    }
    for (const item of items) {
      for (const spring of item.springs) {
        settle(spring, seconds);
      }
      item.energy = Math.max(0, item.energy - seconds / 1.4);
      item.refusal = Math.max(0, item.refusal - seconds / 0.75);
      // Where nothing moves by itself, a pick still sets it going, and it slows to a stop.
      item.clock += seconds * Math.max(alive, Math.min(1, item.energy * 4));
    }
    const speed = Math.round(position.velocity * 5) / 5;
    if (speed !== told) {
      told = speed;
      onSpeed(speed);
    }
  };

  const drawWave = (seconds: number) => {
    waveAge += seconds * 1.5;
    wave.visible = waveAge < 1;
    wave.position.set(middleX, middleY, -radius * 1.2);
    wave.rotation.z = -waveAge;
    wave.scale.setScalar(radius * (0.7 + (1 - (1 - waveAge) ** 3) * 3.4));
    wave.material.opacity = Math.min(1, Math.max(0, 1 - waveAge) * 1.6);
  };

  /** Puts a category in its place. Returns how much of a shadow it throws under the hero. */
  const placeItem = (item: Item) => {
    const { badge, badgeSize, hop, index, jelly, model, squash, tile } = item;
    const { group } = model;
    const offset = offsetOf(index);
    const away = Math.abs(offset);
    const angle = offset * step;
    if (Math.abs(angle) >= 1.5 || away >= ids.length / 2 - 0.05) {
      tile.visible = false;
      group.visible = false;
      return 0;
    }

    // On the wheel. At the entrance it rises from below the page, the outer ones last.
    const near = smooth(1 - away);
    const sunk = (1 - entrance.value) * (2.5 + away * 1.4);
    const arcX = middleX + Math.sin(angle) * WHEEL * radius;
    const arcY =
      middleY + ((Math.cos(angle) - 1) * WHEEL + ARC_LIFT - sunk) * radius;
    const small = SMALL * radius;
    const bob = Math.sin(time * 1.3 + index * 1.7) * alive;

    // The tile lets go of the object as that comes to the front.
    const tileSize = small * (1 - smooth((near - 0.25) / 0.6));
    tile.position.set(arcX, arcY + bob * 0.03 * radius, -radius * 0.75);
    tile.visible =
      tileSize > 0.001 && isInWindow(tile.position, tileSize * TILE_REACH);
    if (tile.visible) {
      tile.rotation.set(0, 0, -angle + bob * 0.025);
      tile.scale.setScalar(tileSize);
      badge.visible = badgeSize.value > 0.001;
      badge.scale.setScalar(Math.max(0.001, badgeSize.value));
      // Upright, however far its tile leans.
      badge.rotation.z = angle + Math.sin(time * 0.9 + index) * 0.15 * alive;
    }

    const size = mix(small * 0.92, radius, near);
    const lift = (hop.value + bob * 0.035 * near) * radius;
    // Along the arc all the way, so that the one that comes and the one that goes stay apart.
    group.position.set(
      arcX,
      mix(
        arcY,
        middleY - (hosting && index === start ? 0 : sunk) * radius,
        near
      ) + lift,
      mix(-radius * 0.45, radius * 0.4, near)
    );
    const shown = isInWindow(group.position, size * MODEL_REACH);
    group.visible = shown && !(hidden && index === start);
    if (shown) {
      const wide = 1 / Math.sqrt(Math.max(0.3, squash.value));
      group.scale.set(size * wide, size * squash.value, size * wide);
      // A shake of the head when it is dropped.
      const shake =
        Math.sin(item.refusal * 26) * item.refusal * item.refusal * 0.6;
      const sway = mix(-0.25, Math.sin(time * 0.55) * 0.28, alive);
      group.rotation.set(
        0.1 + tiltX.value * near,
        shake + (tiltY.value + sway) * near,
        -angle * (1 - near) + bob * 0.03
      );
      jelly.centre.value.copy(group.position);
      jelly.size.value = size;
      jelly.bend.value = still
        ? 0
        : Math.max(-0.4, Math.min(0.4, position.velocity * 0.055));
      jelly.twist.value = item.twist.value;
      jelly.wave.value = item.energy * item.energy * 0.11;
      jelly.phase.value = time * 22;
      model.animate?.(item.clock, item.energy);
    }
    return near * (1 - Math.min(0.7, hop.value));
  };

  const drawShadow = (shade: number) => {
    shadow.visible = shadow.material.map !== null && shade > 0.001;
    shadow.position.set(middleX, middleY - radius * 1.02, -radius * 0.5);
    shadow.scale.set(radius * 0.85 * shade, radius * 0.14 * shade, 1);
  };

  const turnTo = (target: number) => {
    position.target = target;
    const next = wrap(Math.round(target));
    if (next !== front) {
      front = next;
      onFront(next, target < position.value ? -1 : 1);
    }
  };

  const letGo = () => {
    from = undefined;
    Object.assign(position, LOOSE);
  };

  const setQuality = (quality: Quality) => {
    ({ rests } = quality);
    // Nothing has been seen yet that would have to slow down.
    if (rests && entrance.value === 0) {
      life = 0;
    }
    confetti.setCount(quality.confetti);
    for (const { model } of items) {
      model.setClearcoat(quality.clearcoat);
    }
  };

  setQuality(firstQuality);
  showPicks();
  // What was picked before has its badge from the start.
  for (const { badgeSize } of items) {
    badgeSize.jump(badgeSize.target);
  }

  return {
    advance: (seconds) => {
      move(seconds);
      if (waveAge < 1) {
        drawWave(seconds);
      }
      let shade = 0;
      for (const item of items) {
        shade = Math.max(shade, placeItem(item));
      }
      drawShadow(shade * entrance.value);
      if (confetti.flying()) {
        confetti.step(seconds);
      }
    },
    dispose: () => {
      confetti.dispose();
      shadow.material.map?.dispose();
    },
    drag: (moved) => {
      if (from !== undefined) {
        Object.assign(position, GRABBED);
        turnTo(from - moved / pitch());
      }
    },
    drop: (speed) => {
      letGo();
      const thrown = Math.max(-2, Math.min(2, (speed * THROW) / pitch()));
      turnTo(Math.round(position.target - thrown));
    },
    entrance,
    goTo: (index) => {
      const at = Math.round(position.target);
      const half = ids.length / 2;
      turnTo(at + (wrap(index - at + half) - half));
    },
    grab: () => {
      from = position.value;
    },
    greet: (clock) => {
      hidden = false;
      const item = items[start];
      if (item && clock !== undefined) {
        item.clock = clock;
      }
    },
    hero: () => items[start]?.model.group,
    isAsleep,
    isIdle,
    isMoving,
    lookAt: (x, y) => {
      tiltY.target = x * 0.9;
      tiltX.target = y * 0.5;
    },
    setMode: (next) => {
      mode = next;
      showPicks();
    },
    setPicked: (next) => {
      const before = picked;
      picked = next;
      showPicks();
      const hero = items[front];
      if (still || !hero || before.has(hero.id) === next.has(hero.id)) {
        return;
      }
      if (next.has(hero.id)) {
        cheer(hero);
        waveAge = 0;
        const look = lookOf(hero.id, mode);
        wave.material.color.set(look.pop);
        confetti.burst({ size: radius, x: middleX, y: middleY }, [
          look.pop,
          look.ink,
          TILE,
          look.disc,
        ]);
      } else {
        refuse(hero);
      }
    },
    setQuality,
    setRoom: (room) => {
      ({ aspect, middleX, middleY } = room);
      radius = heroIn(room.width, room.height);
      // On a narrow page the ones beside it look in from the edges.
      const beside = Math.min(1.6, ((room.width / 2) * 0.97) / radius);
      step = Math.asin(beside / WHEEL);
    },
    tap: (x, y) => {
      letGo();
      const awayX = x - middleX;
      const awayY = y - middleY;
      if (Math.hypot(awayX, awayY) < radius * 0.95) {
        // Not while another one is still closer to the middle: the page has moved on to the
        // one the wheel turns to, and what was tapped is the one that is seen there.
        return Math.abs(offsetOf(front)) < 0.5;
      }
      for (const { index } of items) {
        const offset = offsetOf(index);
        const angle = offset * step;
        const besideX = Math.sin(angle) * WHEEL * radius;
        const besideY = ((Math.cos(angle) - 1) * WHEEL + ARC_LIFT) * radius;
        if (
          Math.abs(angle) < 1.5 &&
          Math.hypot(awayX - besideX, awayY - besideY) < SMALL * radius * 1.6
        ) {
          // From where the wheel is, not from where it is going: that is what was tapped.
          turnTo(Math.round(position.value + offset));
          break;
        }
      }
      return false;
    },
    turn: (by) => {
      turnTo(Math.round(position.target) + by);
    },
  };
};
