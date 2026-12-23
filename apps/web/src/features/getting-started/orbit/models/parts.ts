import {
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Mesh,
  MeshPhysicalMaterial,
  Vector2,
} from "three";
import type { BufferGeometry, Shape } from "three";
import { mergeVertices } from "three/addons/utils/BufferGeometryUtils.js";

export const glaze = (color: string, metalness = 0.05, glow = 0) =>
  new MeshPhysicalMaterial({
    clearcoat: 0.32,
    clearcoatRoughness: 0.21,
    color,
    emissive: color,
    emissiveIntensity: glow,
    metalness,
    roughness: 0.33,
  });

export const joint = (parent: Group, x = 0, y = 0, z = 0) => {
  const group = new Group();
  group.position.set(x, y, z);
  parent.add(group);
  return group;
};

export const place = (
  parent: Group,
  geometry: BufferGeometry,
  material: MeshPhysicalMaterial,
  x = 0,
  y = 0,
  z = 0
) => {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
};

// Profiles run from bottom to top along Y, in [radius, height] pairs.
export const turn = (profile: [number, number][], segments = 40) =>
  new LatheGeometry(
    profile.map(([r, y]) => new Vector2(r, y)),
    segments
  );

export const button = (
  radius: number,
  height: number,
  lip: number,
  segments = 32
) => {
  const h = height / 2;
  const inset = radius - lip;
  const corner = lip * (1 - Math.SQRT1_2);
  return turn(
    [
      [0, -h],
      [inset, -h],
      [radius - corner, -h + corner],
      [radius, -h + lip],
      [radius, h - lip],
      [radius - corner, h - corner],
      [inset, h],
      [0, h],
    ],
    segments
  );
};

export const bevel = (
  shape: Shape,
  depth: number,
  radius: number,
  segments = 4
) => {
  const geometry = new ExtrudeGeometry(shape, {
    bevelSegments: segments,
    bevelSize: radius,
    bevelThickness: radius,
    curveSegments: 8,
    depth,
  }).translate(0, 0, -depth / 2);
  // Weld the bevel rings so the glaze reflects smoothly across each edge.
  geometry.deleteAttribute("normal");
  geometry.deleteAttribute("uv");
  const rounded = mergeVertices(geometry);
  rounded.computeVertexNormals();
  return rounded;
};
