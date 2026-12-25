import { Group, Mesh, MeshPhysicalMaterial, Vector3 } from "three";
import type { Object3D } from "three";

import { certificate, coins, fund } from "./investments";
import { cup, gamepad, heart } from "./lifestyle";
import { CLEARCOAT } from "./parts";
import { planet, rocket } from "./space";
import { lock, processor, robot } from "./technology";

export interface Model {
  /** Centred on the origin, front towards +Z, up +Y. */
  group: Group;
  /** Time in seconds, energy from 0 at rest to 1 when picked. */
  animate?: (time: number, energy: number) => void;
  setClearcoat: (on: boolean) => void;
}

interface BuiltModel {
  group: Group;
  animate?: (time: number, energy: number) => void;
}

interface Fit {
  centre: Vector3;
  scale: number;
}

const builders: Record<string, () => BuiltModel> = {
  ai: robot,
  bonds: certificate,
  chips: processor,
  cybersecurity: lock,
  defense: rocket,
  etfs: fund,
  "everyday-brands": cup,
  finance: coins,
  gaming: gamepad,
  healthcare: heart,
};

const fits = new Map<string, Fit>();

const isMesh = (part: Object3D): part is Mesh => part instanceof Mesh;

// Fit the actual surface in one world-transform pass over the vertices.
const measureFit = (body: Group): Fit => {
  body.updateMatrixWorld(true);
  const meshes: Mesh[] = [];
  let total = 0;
  body.traverse((part) => {
    if (isMesh(part)) {
      meshes.push(part);
      total += part.geometry.getAttribute("position").count;
    }
  });
  const points = new Float64Array(total * 3);
  const vertex = new Vector3();
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let cursor = 0;
  for (const mesh of meshes) {
    const positions = mesh.geometry.getAttribute("position");
    for (let i = 0; i < positions.count; i += 1) {
      vertex.fromBufferAttribute(positions, i).applyMatrix4(mesh.matrixWorld);
      const { x, y, z } = vertex;
      points[cursor] = x;
      points[cursor + 1] = y;
      points[cursor + 2] = z;
      cursor += 3;
      minX = Math.min(minX, x);
      minY = Math.min(minY, y);
      minZ = Math.min(minZ, z);
      maxX = Math.max(maxX, x);
      maxY = Math.max(maxY, y);
      maxZ = Math.max(maxZ, z);
    }
  }
  const cx = (minX + maxX) / 2;
  const cy = (minY + maxY) / 2;
  const cz = (minZ + maxZ) / 2;
  let radiusSquared = 0;
  for (let i = 0; i < cursor; i += 3) {
    const dx = (points[i] ?? 0) - cx;
    const dy = (points[i + 1] ?? 0) - cy;
    const dz = (points[i + 2] ?? 0) - cz;
    radiusSquared = Math.max(radiusSquared, dx * dx + dy * dy + dz * dz);
  }
  return {
    centre: new Vector3(cx, cy, cz),
    scale: 0.995 / Math.sqrt(radiusSquared),
  };
};

/** Puts the clearcoat on all that is glazed in it, or takes it off. It is on at first. */
export const coatOf = (body: Object3D) => {
  const glazes = new Set<MeshPhysicalMaterial>();
  body.traverse((part) => {
    if (isMesh(part)) {
      for (const material of [part.material].flat()) {
        if (material instanceof MeshPhysicalMaterial) {
          glazes.add(material);
        }
      }
    }
  });
  let coated = true;
  return (on: boolean) => {
    if (on === coated) {
      return;
    }
    coated = on;
    const clearcoat = on ? CLEARCOAT : 0;
    for (const material of glazes) {
      material.clearcoat = clearcoat;
      material.needsUpdate = true;
    }
  };
};

// Fit the actual surface. A box diagonal leaves too much space around curved parts.
export const createModel = (id: string): Model => {
  const key = Object.hasOwn(builders, id) ? id : "";
  const build = key ? builders[key] : undefined;
  const { group: body, animate } = (build ?? planet)();
  let fit = fits.get(key);
  if (!fit) {
    fit = measureFit(body);
    fits.set(key, fit);
  }
  body.scale.multiplyScalar(fit.scale);
  body.position.sub(fit.centre).multiplyScalar(fit.scale);

  const group = new Group();
  group.add(body);
  return { animate, group, setClearcoat: coatOf(body) };
};
