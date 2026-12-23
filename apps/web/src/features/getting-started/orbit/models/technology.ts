import {
  CapsuleGeometry,
  CatmullRomCurve3,
  Group,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import { button, glaze, joint, mergeStatic, place } from "./parts";

export const robot = () => {
  const group = new Group();
  group.rotation.set(0.06, -0.13, -0.08);
  const periwinkle = glaze("#8973ff", 0.13);
  const ink = glaze("#18214a", 0.23);
  const mint = glaze("#5affdc", 0, 0.56);
  const mango = glaze("#ff9f25", 0.18);
  place(group, new RoundedBoxGeometry(1.62, 1.28, 1.13, 7, 0.49), periwinkle);
  const visor = new RoundedBoxGeometry(1.42, 0.95, 0.64, 6, 0.315);
  place(group, visor, ink, 0, -0.025, 0.424).scale.z = 0.56;
  const ears = button(0.313, 0.24, 0.103);
  const cap = button(0.183, 0.07, 0.032);
  const eyes = joint(group, 0, 0.033, 0.594);
  const eye = new CapsuleGeometry(0.081, 0.156, 6, 20);
  for (const side of [-1, 1]) {
    place(group, ears, mango, side * 0.8, -0.046).rotation.z = Math.PI / 2;
    place(group, cap, periwinkle, side * 0.915, -0.046).rotation.z =
      Math.PI / 2;
    place(eyes, eye, mint, side * 0.277).scale.z = 0.56;
  }
  const smile = joint(group, 0, -0.085, 0.599);
  const halfArc = 1.06;
  const radius = 0.114;
  const tip = new SphereGeometry(0.029, 12, 8);
  place(
    smile,
    new TorusGeometry(radius, 0.029, 10, 20, 2 * halfArc),
    mint
  ).rotation.z = -Math.PI / 2 - halfArc;
  for (const angle of [-halfArc, halfArc]) {
    place(
      smile,
      tip,
      mint,
      radius * Math.sin(angle),
      -radius * Math.cos(angle)
    );
  }
  const aerial = joint(group, 0.1, 0.55);
  aerial.rotation.z = -0.27;
  place(aerial, new CapsuleGeometry(0.048, 0.3, 4, 16, 4), ink, 0, 0.16);
  place(aerial, new SphereGeometry(0.143, 28, 18), mango, 0, 0.339);
  place(
    aerial,
    new TorusGeometry(0.218, 0.027, 10, 36),
    mint,
    0,
    0.339
  ).rotation.x = 1.21;
  mergeStatic(group, [eyes, aerial]);
  return {
    group,
    animate: (time: number, energy: number) => {
      const blink = Math.max(0, Math.cos(time * 2.12 - 2.3));
      eyes.scale.y = (1 - 0.9 * blink ** 150) * (1 + energy * 0.18);
      eyes.position.x = Math.sin(time * 1.7) * 0.029;
      aerial.rotation.z = -0.27 + (0.045 + energy * 0.28) * Math.sin(time * 8);
    },
  };
};

export const processor = () => {
  const group = new Group();
  group.rotation.set(-0.57, 0.28, -0.31);
  const navy = glaze("#172456", 0.36);
  const gold = glaze("#ffb12f", 0.58);
  const aqua = glaze("#27f6e9", 0.14, 0.36);
  const iris = glaze("#6753fa", 0.2);
  place(group, new RoundedBoxGeometry(1.48, 1.48, 0.42, 5, 0.19), navy);
  place(
    group,
    new RoundedBoxGeometry(1.14, 1.14, 0.18, 4, 0.084),
    iris,
    0,
    0,
    0.199
  );
  place(group, new RoundedBoxGeometry(1, 1, 0.15, 4, 0.073), aqua, 0, 0, 0.27);
  const pin = new RoundedBoxGeometry(0.18, 0.39, 0.172, 2, 0.068);
  for (let i = 0; i < 4; i += 1) {
    const edge = joint(group);
    edge.rotation.z = (i * Math.PI) / 2;
    for (const x of [-0.37, 0, 0.37]) {
      place(edge, pin, gold, x, 0.805, -0.046).rotation.x = -0.32;
    }
  }
  const tower = new RoundedBoxGeometry(0.244, 0.244, 0.36, 3, 0.06);
  const skyline = joint(group, 0, 0, 0.336);
  const heights = [0.13, 0.23, 0.12, 0.25, 0.44, 0.18, 0.36, 0.21, 0.295];
  const blocks = heights.map((height, i) => {
    const block = place(
      skyline,
      tower,
      i === 4 ? gold : iris,
      ((i % 3) - 1) * 0.292,
      (Math.floor(i / 3) - 1) * 0.292,
      height / 2
    );
    block.scale.z = height / 0.36;
    return { block, height, phase: i * 1.3 };
  });
  mergeStatic(
    group,
    blocks.map(({ block }) => block)
  );
  return {
    group,
    animate: (time: number, energy: number) => {
      for (const { block, height, phase } of blocks) {
        const size =
          height * (1 + (0.065 + energy * 0.38) * Math.sin(time * 4 + phase));
        block.position.z = size / 2;
        block.scale.z = size / 0.36;
      }
      aqua.emissiveIntensity = 0.36 + energy * 0.48;
    },
  };
};

export const lock = () => {
  const group = new Group();
  group.rotation.set(0.09, -0.21, -0.125);
  const jade = glaze("#09c69d", 0.14);
  const ink = glaze("#152048", 0.26);
  const lemon = glaze("#ffcf35", 0.37);
  const chrome = glaze("#b5dcff", 0.61);
  place(
    group,
    new RoundedBoxGeometry(1.49, 1.15, 0.84, 7, 0.328),
    jade,
    0,
    -0.365
  );
  const arch = joint(group);
  const path = new CatmullRomCurve3([
    new Vector3(-0.427, -0.07, 0),
    new Vector3(-0.427, 0.48, 0),
    new Vector3(-0.371, 0.694, 0),
    new Vector3(-0.214, 0.851, 0),
    new Vector3(0, 0.907, 0),
    new Vector3(0.214, 0.851, 0),
    new Vector3(0.371, 0.694, 0),
    new Vector3(0.427, 0.48, 0),
    new Vector3(0.427, -0.07, 0),
  ]);
  place(arch, new TubeGeometry(path, 48, 0.145, 24), chrome);
  const socket = button(0.183, 0.096, 0.033);
  for (const side of [-1, 1]) {
    place(group, socket, ink, side * 0.427, 0.193);
  }
  place(
    group,
    button(0.34, 0.103, 0.044, 48),
    lemon,
    0,
    -0.35,
    0.424
  ).rotation.x = Math.PI / 2;
  place(
    group,
    new SphereGeometry(0.129, 32, 20),
    ink,
    0,
    -0.285,
    0.46
  ).scale.z = 0.49;
  place(
    group,
    new RoundedBoxGeometry(0.153, 0.256, 0.076, 4, 0.037),
    ink,
    0,
    -0.426,
    0.475
  );
  mergeStatic(group, [arch]);
  return {
    group,
    animate: (time: number, energy: number) => {
      arch.position.y = energy * (0.025 + 0.051 * Math.sin(time * 14));
    },
  };
};
