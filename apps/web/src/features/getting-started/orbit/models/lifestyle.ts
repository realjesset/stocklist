import {
  CatmullRomCurve3,
  Group,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

import { bevel, button, glaze, joint, mergeStatic, place, turn } from "./parts";

// Pinch the crown and taper the underside while keeping the inflated cheeks.
const heartGeometry = () => {
  const geometry = new SphereGeometry(1, 80, 54);
  const positions = geometry.getAttribute("position");
  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const cleft = 0.44 * Math.max(0, y) ** 3 * Math.exp(-21 * x * x);
    positions.setXYZ(
      i,
      x * (1 + 0.4 * y),
      0.98 * y - cleft,
      z * (0.6 + y * 0.095)
    );
  }
  geometry.computeVertexNormals();
  return geometry;
};

export const heart = () => {
  const group = new Group();
  group.rotation.set(0.035, -0.13, 0.067);
  const cherry = glaze("#f42754");
  const vanilla = glaze("#fff6df");
  const teal = glaze("#0bc9bc", 0.16);
  const sun = glaze("#ffb627", 0.4);
  const pulse = joint(group);
  place(pulse, heartGeometry(), cherry).scale.x = 1.14;
  const cross = new RoundedBoxGeometry(0.695, 0.239, 0.176, 5, 0.084);
  place(pulse, cross, vanilla, -0.04, 0.06, 0.583);
  place(pulse, cross, vanilla, -0.04, 0.06, 0.585).rotation.z = Math.PI / 2;
  const pill = joint(group, 0.639, -0.483, 0.332);
  pill.rotation.z = -0.75;
  const half = turn([
    [0, 0],
    [0.174, 0],
    [0.188, 0.01],
    [0.19, 0.094],
    [0.19, 0.184],
    [0.184, 0.232],
    [0.164, 0.279],
    [0.134, 0.318],
    [0.095, 0.349],
    [0.05, 0.368],
    [0, 0.375],
  ]);
  place(pill, half, vanilla);
  place(pill, half, teal).rotation.x = Math.PI;
  place(pill, new TorusGeometry(0.181, 0.019, 10, 40), sun).rotation.x =
    Math.PI / 2;
  mergeStatic(group, [pulse, pill]);
  return {
    group,
    animate: (time: number, energy: number) => {
      const beat = Math.max(0, Math.sin(time * 5.5)) ** 6;
      const echo = Math.max(0, Math.sin(time * 5.5 - 1.27)) ** 8;
      pulse.scale.setScalar(
        0.96 - energy * 0.05 + (0.04 + energy * 0.05) * (beat + 0.53 * echo)
      );
      pill.rotation.z = -0.75 + (0.07 + 0.23 * energy) * Math.sin(time * 3.8);
    },
  };
};

export const cup = () => {
  const group = new Group();
  group.rotation.set(0.16, -0.105, -0.16, "ZXY");
  const coral = glaze("#ff543b");
  const melon = glaze("#ffbc1c");
  const cream = glaze("#fff1cd");
  const sea = glaze("#008782", 0.15);
  place(
    group,
    turn(
      [
        [0, -0.95],
        [0.381, -0.95],
        [0.427, -0.936],
        [0.45, -0.895],
        [0.475, -0.62],
        [0.5, -0.35],
        [0.525, -0.08],
        [0.55, 0.19],
        [0.573, 0.446],
        [0, 0.446],
      ],
      48
    ),
    coral
  );
  place(
    group,
    turn(
      [
        [0.472, -0.606],
        [0.489, -0.61],
        [0.505, -0.59],
        [0.525, -0.373],
        [0.546, -0.15],
        [0.566, 0.066],
        [0.573, 0.15],
        [0.56, 0.166],
        [0.54, 0.17],
      ],
      48
    ),
    melon
  );
  place(group, button(0.638, 0.155, 0.064, 56), sea, 0, 0.425);
  place(
    group,
    turn(
      [
        [0, 0.48],
        [0.539, 0.48],
        [0.515, 0.551],
        [0.463, 0.586],
        [0.35, 0.607],
        [0.19, 0.617],
        [0, 0.619],
      ],
      48
    ),
    cream
  );
  const straw = joint(group, -0.106, 0.58);
  const bend = new CatmullRomCurve3([
    new Vector3(0, 0, 0),
    new Vector3(0, 0.21, 0),
    new Vector3(0.018, 0.29, 0),
    new Vector3(0.068, 0.34, 0),
    new Vector3(0.347, 0.465, 0),
  ]);
  place(straw, new TubeGeometry(bend, 26, 0.087, 20), coral);
  place(
    straw,
    new TorusGeometry(0.074, 0.014, 10, 24),
    coral,
    0.347,
    0.465
  ).rotation.set(-Math.atan2(0.125, 0.279), Math.PI / 2, 0, "YXZ");
  place(straw, button(0.061, 0.024, 0.009), sea, 0.324, 0.455).rotation.z =
    -Math.atan2(0.279, 0.125);
  const badge = joint(group, 0, -0.222, 0.515);
  badge.rotation.x = 0.095;
  place(badge, button(0.256, 0.098, 0.046, 40), cream).rotation.x = Math.PI / 2;
  const fruit = new SphereGeometry(1, 24, 16);
  place(badge, fruit, coral, 0, -0.026, 0.05).scale.set(0.141, 0.128, 0.069);
  const leaf = place(badge, fruit, sea, 0.057, 0.114, 0.063);
  leaf.scale.set(0.091, 0.044, 0.036);
  leaf.rotation.z = 0.58;
  mergeStatic(group, [straw, leaf]);
  return {
    group,
    animate: (time: number, energy: number) => {
      straw.rotation.z = (0.023 + 0.174 * energy) * (Math.sin(time * 7) - 1);
      leaf.rotation.z = 0.58 + energy * 0.42 * Math.sin(time * 12);
    },
  };
};

const gamepadShell = () => {
  const shape = new Shape();
  shape.moveTo(0, 0.287);
  shape.bezierCurveTo(0.235, 0.287, 0.43, 0.382, 0.617, 0.305);
  shape.bezierCurveTo(0.805, 0.228, 0.914, -0.413, 0.773, -0.463);
  shape.bezierCurveTo(0.652, -0.506, 0.56, -0.298, 0.42, -0.256);
  shape.bezierCurveTo(0.286, -0.216, -0.286, -0.216, -0.42, -0.256);
  shape.bezierCurveTo(-0.56, -0.298, -0.652, -0.506, -0.773, -0.463);
  shape.bezierCurveTo(-0.914, -0.413, -0.805, 0.228, -0.617, 0.305);
  shape.bezierCurveTo(-0.43, 0.382, -0.235, 0.287, 0, 0.287);
  return bevel(shape, 0.151, 0.147, 7, 24);
};

export const gamepad = () => {
  const group = new Group();
  group.rotation.set(0.155, 0.104, 0.138);
  const lilac = glaze("#ad87ff");
  const ink = glaze("#222053", 0.18);
  const poppy = glaze("#ff4c54");
  const lime = glaze("#c4ff4b", 0.09, 0.16);
  place(group, gamepadShell(), lilac);
  const shoulder = new RoundedBoxGeometry(0.36, 0.17, 0.262, 3, 0.07);
  const socket = button(0.14, 0.069, 0.031);
  const stem = button(0.075, 0.1, 0.022, 20);
  const stick = button(0.11, 0.084, 0.034);
  const sticks = [-1, 1].map((side) => {
    place(group, shoulder, ink, side * 0.488, 0.42, -0.038).rotation.z =
      -side * 0.09;
    const x = side * 0.18;
    const y = -0.07;
    place(group, socket, ink, x, y, 0.236).rotation.x = Math.PI / 2;
    const pivot = joint(group, x, y, 0.25);
    place(pivot, stem, lilac, 0, 0, 0.054).rotation.x = Math.PI / 2;
    place(pivot, stick, ink, 0, 0, 0.114).rotation.x = Math.PI / 2;
    return { pivot, side };
  });
  const direction = new RoundedBoxGeometry(0.38, 0.132, 0.1, 3, 0.035);
  place(group, direction, ink, -0.51, 0.102, 0.249);
  place(group, direction, ink, -0.51, 0.102, 0.251).rotation.z = Math.PI / 2;
  const key = button(0.076, 0.1, 0.033, 24);
  for (let i = 0; i < 4; i += 1) {
    const angle = (i * Math.PI) / 2;
    place(
      group,
      key,
      i % 2 === 0 ? poppy : lime,
      0.518 + 0.135 * Math.cos(angle),
      0.102 + 0.135 * Math.sin(angle),
      0.25
    ).rotation.x = Math.PI / 2;
  }
  place(
    group,
    new RoundedBoxGeometry(0.233, 0.06, 0.048, 3, 0.022),
    lime,
    0,
    0.238,
    0.23
  );
  mergeStatic(
    group,
    sticks.map(({ pivot }) => pivot)
  );
  return {
    group,
    animate: (time: number, energy: number) => {
      const amplitude = 0.088 + energy * 0.39;
      for (const { pivot, side } of sticks) {
        pivot.rotation.x = amplitude * Math.sin(time * 5 + side);
        pivot.rotation.y = amplitude * Math.cos(time * 5 + side);
      }
    },
  };
};
