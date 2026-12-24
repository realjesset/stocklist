import { Group, Shape, SphereGeometry, TorusGeometry } from "three";

import { bevel, button, glaze, joint, mergeStatic, place, turn } from "./parts";

export const planet = () => {
  const group = new Group();
  const violet = glaze("#7154f6");
  const peach = glaze("#ff7660");
  const honey = glaze("#ffbf33", 0.32);
  const mint = glaze("#59eada");
  const globe = joint(group);
  globe.rotation.z = -0.32;
  place(globe, new SphereGeometry(0.72, 48, 32), violet);
  place(
    globe,
    new TorusGeometry(0.644, 0.033, 10, 48),
    peach,
    0,
    0.325
  ).rotation.x = Math.PI / 2;
  place(
    globe,
    new TorusGeometry(0.581, 0.018, 8, 48),
    mint,
    0,
    0.43
  ).rotation.x = Math.PI / 2;
  const orbit = joint(group);
  orbit.rotation.set(1.17, 0.06, 0.36, "ZXY");
  place(orbit, new TorusGeometry(1, 0.049, 12, 64), honey);
  const pebble = new SphereGeometry(1, 20, 14);
  const moons = joint(orbit);
  place(moons, pebble, mint, 1).scale.setScalar(0.105);
  place(moons, pebble, peach, -1).scale.setScalar(0.105);
  mergeStatic(group, [globe, moons]);
  return {
    group,
    animate: (time: number, energy: number) => {
      moons.rotation.z = 0.5 * time + energy * 0.8;
      globe.rotation.z = -0.32 + 0.1 * Math.sin(time * 1.5);
    },
  };
};

export const rocket = () => {
  const group = new Group();
  group.rotation.set(0.06, -0.15, -0.247, "ZXY");
  const shell = glaze("#fff0c7");
  const red = glaze("#fa413b", 0.12);
  const blue = glaze("#1745ae", 0.34);
  const amber = glaze("#ff9d16", 0.12, 0.32);
  place(
    group,
    turn(
      [
        [0, -0.61],
        [0.23, -0.61],
        [0.29, -0.58],
        [0.36, -0.48],
        [0.426, -0.29],
        [0.454, -0.11],
        [0.462, 0.07],
        [0.447, 0.25],
        [0.414, 0.39],
        [0.362, 0.53],
        [0.32, 0.56],
        [0, 0.56],
      ],
      48
    ),
    shell
  );
  place(
    group,
    turn(
      [
        [0, 0.47],
        [0.375, 0.47],
        [0.391, 0.485],
        [0.39, 0.51],
        [0.344, 0.62],
        [0.287, 0.726],
        [0.212, 0.831],
        [0.145, 0.903],
        [0.091, 0.945],
        [0.05, 0.962],
        [0, 0.968],
      ],
      48
    ),
    red
  );
  const fin = new Shape();
  fin.moveTo(0.28, -0.47);
  fin.lineTo(0.35, -0.16);
  fin.bezierCurveTo(0.53, -0.2, 0.67, -0.41, 0.65, -0.68);
  fin.quadraticCurveTo(0.65, -0.74, 0.59, -0.69);
  fin.quadraticCurveTo(0.48, -0.54, 0.28, -0.47);
  const wing = bevel(fin, 0.07, 0.057, 6);
  for (const angle of [0, Math.PI, Math.PI / 2]) {
    place(group, wing, red).rotation.y = angle;
  }
  const window = joint(group, 0, 0.087, 0.422);
  window.rotation.x = -0.06;
  place(window, button(0.236, 0.098, 0.04, 48), blue).rotation.x = Math.PI / 2;
  place(window, new TorusGeometry(0.203, 0.022, 10, 48), amber, 0, 0, 0.047);
  const bubble = new SphereGeometry(1, 28, 18);
  place(window, bubble, blue, 0, 0, 0.048).scale.set(0.182, 0.182, 0.088);
  place(window, bubble, shell, -0.066, 0.078, 0.118).scale.set(
    0.031,
    0.031,
    0.018
  );
  place(group, button(0.275, 0.14, 0.042), blue, 0, -0.625);
  const flame = joint(group, 0, -0.673);
  const plume = turn(
    [
      [0, -0.416],
      [0.037, -0.4],
      [0.105, -0.313],
      [0.162, -0.21],
      [0.183, -0.135],
      [0.177, -0.07],
      [0.14, 0],
      [0, 0.02],
    ],
    32
  );
  place(flame, plume, amber);
  place(flame, plume, shell, 0, -0.025, 0.113).scale.set(0.49, 0.68, 0.46);
  mergeStatic(group, [flame]);
  return {
    group,
    animate: (time: number, energy: number) => {
      flame.scale.y =
        0.847 + energy * 0.053 + (0.04 + energy * 0.06) * Math.sin(time * 25);
      flame.rotation.z = (0.04 + 0.14 * energy) * Math.sin(time * 17);
      amber.emissiveIntensity = 0.32 + energy * 0.45;
    },
  };
};
