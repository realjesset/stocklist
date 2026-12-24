import {
  CatmullRomCurve3,
  Group,
  Shape,
  SphereGeometry,
  TorusGeometry,
  TubeGeometry,
  Vector3,
} from "three";

import { bevel, button, glaze, joint, mergeStatic, place, turn } from "./parts";

const star = () => {
  const shape = new Shape();
  shape.moveTo(0, 0.211);
  for (let i = 1; i < 10; i += 1) {
    const angle = (i * Math.PI) / 5;
    const radius = i % 2 === 0 ? 0.211 : 0.123;
    shape.lineTo(Math.sin(angle) * radius, Math.cos(angle) * radius);
  }
  shape.closePath();
  return bevel(shape, 0.029, 0.026);
};

export const coins = () => {
  const group = new Group();
  group.rotation.set(0.19, -0.095, -0.055);
  const gold = glaze("#ffb421", 0.55);
  const copper = glaze("#ee7521", 0.47);
  const jade = glaze("#00947f", 0.27);
  const lemon = glaze("#ffe573", 0.32);
  const coin = button(0.71, 0.214, 0.066, 56);
  const groove = new TorusGeometry(0.695, 0.021, 8, 56);
  for (const [i, x] of [-0.022, 0.064, -0.047].entries()) {
    const y = -0.754 + i * 0.214;
    const size = 0.845 + 0.075 * i;
    place(group, coin, gold, x, y).scale.set(size, 1, size);
    const rim = place(group, groove, copper, x, y);
    rim.scale.set(size, size, 1);
    rim.rotation.x = Math.PI / 2;
  }
  place(group, button(0.565, 0.05, 0.021, 48), copper, -0.047, -0.224);
  const medal = joint(group, 0.054, 0.463);
  // Turn around the stack's vertical axis so the rim stays seated as it spins.
  medal.rotation.set(-0.429, -0.137, -0.14, "YXZ");
  place(medal, coin, gold).rotation.x = Math.PI / 2;
  place(medal, groove, copper);
  place(medal, button(0.552, 0.058, 0.024, 48), jade, 0, 0, 0.11).rotation.x =
    Math.PI / 2;
  place(medal, new TorusGeometry(0.56, 0.036, 12, 56), lemon, 0, 0, 0.119);
  place(medal, star(), lemon, 0, -0.019, 0.17).scale.set(1.64, 1.64, 1.22);
  mergeStatic(group, [medal]);
  return {
    group,
    animate: (time: number, energy: number) => {
      medal.rotation.y = -0.137 + (0.072 + 0.57 * energy) * Math.sin(time * 3);
      medal.rotation.z = -0.14 + energy * 0.29 * Math.sin(time * 6);
    },
  };
};

// Offset both straight edges by the same distance, even at the inner rim.
const slice = (angle: number, depth: number) => {
  const shape = new Shape();
  const outer = angle / 2 - Math.asin(0.102 / 0.907);
  const inner = angle / 2 - Math.asin(0.102 / 0.427);
  shape.absarc(0, 0, 0.907, -outer, outer, false);
  shape.absarc(0, 0, 0.427, inner, -inner, true);
  shape.closePath();
  const curveSegments = Math.max(8, Math.ceil(14 * outer));
  return bevel(shape, depth, 0.08, 6, curveSegments).translate(-0.65, 0, 0);
};

export const fund = () => {
  const group = new Group();
  group.rotation.set(-0.55, -0.165, 0.065);
  const segments = [
    { color: "#ffb41e", share: 0.25 },
    { color: "#ff5160", share: 0.17 },
    { color: "#624be6", share: 0.39 },
    { color: "#00c7aa", share: 0.19 },
  ];
  let start = 0;
  const wedges = segments.map(({ color, share }, i) => {
    const angle = share * Math.PI * 2;
    const pivot = joint(group);
    pivot.rotation.z = start + angle / 2;
    start += angle;
    const raised = i === 0;
    const wedge = place(
      pivot,
      slice(angle, raised ? 0.443 : 0.321),
      glaze(color, 0.11),
      0.65,
      0,
      raised ? 0.061 : 0
    );
    return { raised, wedge };
  });
  mergeStatic(
    group,
    wedges.map(({ wedge }) => wedge)
  );
  return {
    group,
    animate: (time: number, energy: number) => {
      const spread = energy * (0.85 + 0.15 * Math.sin(time * 9));
      for (const { wedge, raised } of wedges) {
        wedge.position.x = 0.65 + 0.055 * spread;
        wedge.scale.set(1 - 0.22 * spread, 1 - 0.14 * spread, 1);
        wedge.position.z = raised ? 0.061 + spread * 0.099 : 0;
      }
    },
  };
};

const scroll = () => {
  const points: Vector3[] = [];
  for (let i = 0; i <= 80; i += 1) {
    const angle = (i * Math.PI) / 20;
    const radius = 0.307 - i * 0.0028;
    points.push(
      new Vector3(radius * Math.cos(angle), 0, radius * Math.sin(angle))
    );
  }
  return new TubeGeometry(new CatmullRomCurve3(points), 76, 0.037, 10);
};

export const certificate = () => {
  const group = new Group();
  group.rotation.set(0.149, -0.32, -0.975);
  const parchment = glaze("#ffdd96");
  const gold = glaze("#ffad1b", 0.43);
  const wax = glaze("#e82145", 0.12);
  const claret = glaze("#9e1657");
  place(
    group,
    turn(
      [
        [0, -0.853],
        [0.292, -0.853],
        [0.334, -0.877],
        [0.371, -0.865],
        [0.38, -0.826],
        [0.37, -0.68],
        [0.36, -0.47],
        [0.354, -0.24],
        [0.351, 0],
        [0.354, 0.24],
        [0.36, 0.47],
        [0.37, 0.68],
        [0.38, 0.826],
        [0.371, 0.865],
        [0.334, 0.877],
        [0.292, 0.853],
        [0, 0.853],
      ],
      48
    ),
    parchment
  );
  const coil = scroll();
  const tip = new SphereGeometry(coil.parameters.radius, 12, 8);
  const trim = new TorusGeometry(0.362, 0.024, 10, 48);
  for (const side of [-1, 1]) {
    const end = joint(group, 0, 0.865 * side);
    place(end, coil, gold);
    for (const t of [0, 1]) {
      place(end, tip, gold).position.copy(coil.parameters.path.getPoint(t));
    }
    place(group, trim, gold, 0, 0.68 * side).rotation.x = Math.PI / 2;
  }
  place(group, button(0.39, 0.407, 0.039, 48), claret);
  place(group, button(0.399, 0.313, 0.035, 48), wax);
  const seal = joint(group, 0, 0, 0.38);
  seal.rotation.z = 0.975;
  const ribbon = new Shape();
  ribbon.moveTo(-0.102, -0.08);
  ribbon.lineTo(-0.108, -0.683);
  ribbon.lineTo(0, -0.604);
  ribbon.lineTo(0.108, -0.683);
  ribbon.lineTo(0.102, -0.08);
  ribbon.closePath();
  const tail = bevel(ribbon, 0.039, 0.021, 3);
  const left = place(seal, tail, claret, 0, 0, 0.003);
  const right = place(seal, tail, wax, 0, 0, 0.031);
  left.rotation.z = -0.457;
  right.rotation.z = 0.215;
  right.scale.y = 0.87;
  place(seal, button(0.323, 0.167, 0.072, 48), wax, 0, 0, 0.087).rotation.x =
    Math.PI / 2;
  place(seal, new TorusGeometry(0.247, 0.027, 10, 40), claret, 0, 0, 0.166);
  place(seal, star(), gold, 0, -0.009, 0.184).scale.setScalar(0.804);
  mergeStatic(group, [left, right]);
  return {
    group,
    animate: (time: number, energy: number) => {
      const sway = 0.035 + energy * 0.204;
      left.rotation.z = -0.457 + sway * Math.sin(time * 4);
      right.rotation.z = 0.215 + sway * Math.sin(time * 4 - 0.64);
    },
  };
};
