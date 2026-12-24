import {
  ExtrudeGeometry,
  Group,
  LatheGeometry,
  Material,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  Vector2,
} from "three";
import type { BufferGeometry, Object3D, Shape } from "three";
import {
  mergeGeometries,
  mergeVertices,
} from "three/addons/utils/BufferGeometryUtils.js";

export const CLEARCOAT = 0.32;

export const glaze = (color: string, metalness = 0.05, glow = 0) =>
  new MeshPhysicalMaterial({
    clearcoat: CLEARCOAT,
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
  segments = 4,
  curveSegments = 8
) => {
  const geometry = new ExtrudeGeometry(shape, {
    bevelSegments: segments,
    bevelSize: radius,
    bevelThickness: radius,
    curveSegments,
    depth,
  }).translate(0, 0, -depth / 2);
  // Weld the bevel rings so the glaze reflects smoothly across each edge.
  geometry.deleteAttribute("normal");
  geometry.deleteAttribute("uv");
  const rounded = mergeVertices(geometry);
  geometry.dispose();
  rounded.computeVertexNormals();
  return rounded;
};

const isMesh = (node: Object3D): node is Mesh => node instanceof Mesh;
const isGroup = (node: Object3D): node is Group => node instanceof Group;
const isMaterial = (value: unknown): value is Material =>
  value instanceof Material;

const collectStatic = (
  parent: Object3D,
  animated: ReadonlySet<Object3D>,
  buckets: Map<Material, Mesh[]>,
  groups: Group[]
) => {
  for (const child of parent.children) {
    if (animated.has(child)) {
      continue;
    }
    if (isMesh(child)) {
      if (isMaterial(child.material)) {
        const bucket = buckets.get(child.material);
        if (bucket) {
          bucket.push(child);
        } else {
          buckets.set(child.material, [child]);
        }
      }
    } else if (isGroup(child)) {
      collectStatic(child, animated, buckets, groups);
      groups.push(child);
    }
  }
};

const mergeScope = (scope: Object3D, animated: ReadonlySet<Object3D>) => {
  const buckets = new Map<Material, Mesh[]>();
  const groups: Group[] = [];
  collectStatic(scope, animated, buckets, groups);

  const inverseScope = new Matrix4().copy(scope.matrixWorld).invert();
  const relative = new Matrix4();
  for (const [material, meshes] of buckets) {
    if (meshes.length < 2) {
      continue;
    }
    const allIndexed = meshes.every((mesh) => mesh.geometry.index !== null);
    const prepared: BufferGeometry[] = [];
    for (const mesh of meshes) {
      const baked =
        !allIndexed && mesh.geometry.index !== null
          ? mesh.geometry.toNonIndexed()
          : mesh.geometry.clone();
      baked.deleteAttribute("uv");
      relative.multiplyMatrices(inverseScope, mesh.matrixWorld);
      baked.applyMatrix4(relative);
      prepared.push(baked);
    }
    const merged = mergeGeometries(prepared, false);
    for (const geometry of prepared) {
      geometry.dispose();
    }
    for (const mesh of meshes) {
      mesh.removeFromParent();
    }
    scope.add(new Mesh(merged, material));
  }

  for (const group of groups) {
    if (group.children.length === 0) {
      group.removeFromParent();
    }
  }
};

/**
 * Merges static meshes sharing a material inside each rigid scope.
 * Nodes in `keep` are touched by `animate`, so merging never crosses them;
 * animated groups still merge static meshes inside themselves.
 */
export const mergeStatic = (root: Group, keep: readonly Object3D[] = []) => {
  const animated = new Set<Object3D>(keep);
  const original = new Set<BufferGeometry>();
  root.traverse((node) => {
    if (isMesh(node)) {
      original.add(node.geometry);
    }
  });
  root.updateMatrixWorld(true);

  mergeScope(root, animated);
  for (const node of animated) {
    if (!isMesh(node)) {
      mergeScope(node, animated);
    }
  }

  const live = new Set<BufferGeometry>();
  root.traverse((node) => {
    if (isMesh(node)) {
      node.geometry.deleteAttribute("uv");
      live.add(node.geometry);
    }
  });
  for (const geometry of original) {
    if (!live.has(geometry)) {
      geometry.dispose();
    }
  }
};
