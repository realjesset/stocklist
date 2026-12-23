import {
  CapsuleGeometry,
  Color,
  DynamicDrawUsage,
  InstancedMesh,
  MeshStandardMaterial,
  Object3D,
  TorusGeometry,
} from "three";
import type { BufferGeometry, Scene } from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

/*
 * The burst when a category is picked: three kinds of toy crumbs thrown out from behind the
 * object. Where each one is follows from the time since the burst alone.
 */

const EACH = 22;
const LASTS = 1.7;
const GRAVITY = 9;

interface Crumb {
  size: number;
  spin: number;
  x: number;
  y: number;
  z: number;
}

const throwCrumb = (index: number): Crumb => {
  // All the way round, more of it upwards.
  const angle = (index / EACH) * Math.PI * 2 + Math.random() * 0.5;
  const speed = 3.2 + Math.random() * 3.6;
  return {
    size: 0.6 + Math.random() * 0.7,
    spin: (Math.random() - 0.5) * 16,
    x: Math.cos(angle) * speed,
    y: Math.sin(angle) * speed + 2.6,
    z: Math.random() * 2.4,
  };
};

export const createConfetti = (scene: Scene) => {
  const geometries: BufferGeometry[] = [
    new TorusGeometry(0.07, 0.03, 8, 18),
    new CapsuleGeometry(0.035, 0.12, 4, 10),
    new RoundedBoxGeometry(0.12, 0.12, 0.12, 2, 0.03),
  ];
  const material = new MeshStandardMaterial({ roughness: 0.35 });
  const kinds = geometries.map((geometry) => {
    const mesh = new InstancedMesh(geometry, material, EACH);
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return {
      crumbs: Array.from({ length: EACH }, (_, at) => throwCrumb(at)),
      mesh,
    };
  });
  const place = new Object3D();
  const color = new Color();
  let age = LASTS;
  let size = 1;
  let x = 0;
  let y = 0;

  return {
    burst: (at: { size: number; x: number; y: number }, colors: string[]) => {
      ({ size, x, y } = at);
      age = 0;
      for (const kind of kinds) {
        kind.crumbs = kind.crumbs.map((_, index) => throwCrumb(index));
        for (let index = 0; index < EACH; index += 1) {
          kind.mesh.setColorAt(
            index,
            color.set(colors[index % colors.length] ?? "#fff")
          );
        }
        if (kind.mesh.instanceColor) {
          kind.mesh.instanceColor.needsUpdate = true;
        }
      }
    },
    dispose: () => {
      for (const { mesh } of kinds) {
        mesh.geometry.dispose();
        mesh.dispose();
      }
      material.dispose();
    },
    step: (seconds: number) => {
      age += seconds;
      const flying = age < LASTS;
      // Thrown hard, then held back by the air.
      const reach = (1 - Math.exp(-age * 2.6)) / 2.6;
      const left = 1 - age / LASTS;
      for (const { crumbs, mesh } of kinds) {
        mesh.visible = flying;
        if (!flying) {
          continue;
        }
        for (const [index, crumb] of crumbs.entries()) {
          place.position.set(
            x + crumb.x * reach * size,
            y + (crumb.y * reach - GRAVITY * 0.18 * age * age) * size,
            crumb.z * reach * size
          );
          place.rotation.set(crumb.spin * age, crumb.spin * age * 0.7, index);
          place.scale.setScalar(
            crumb.size * size * Math.min(1, age * 14) * Math.min(1, left * 3)
          );
          place.updateMatrix();
          mesh.setMatrixAt(index, place.matrix);
        }
        mesh.instanceMatrix.needsUpdate = true;
      }
    },
  };
};
