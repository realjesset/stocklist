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

import { QUALITY } from "@/lib/effects/tuning";

/*
 * The burst when a category is picked: three kinds of toy crumbs thrown out from behind the
 * object. Where each one is follows from the time since the burst alone.
 */

/** As many of each kind as the tier with the most of them throws. */
const EACH = Math.max(
  ...Object.values(QUALITY).map(({ confetti }) => confetti)
);
const LASTS = 1.7;
const GRAVITY = 9;

interface Crumb {
  size: number;
  spin: number;
  x: number;
  y: number;
  z: number;
}

const throwCrumb = (crumb: Crumb, index: number, total: number) => {
  // All the way round, more of it upwards.
  const angle = (index / total) * Math.PI * 2 + Math.random() * 0.5;
  const speed = 3.2 + Math.random() * 3.6;
  crumb.size = 0.6 + Math.random() * 0.7;
  crumb.spin = (Math.random() - 0.5) * 16;
  crumb.x = Math.cos(angle) * speed;
  crumb.y = Math.sin(angle) * speed + 2.6;
  crumb.z = Math.random() * 2.4;
};

export const createConfetti = (scene: Scene) => {
  const geometries: BufferGeometry[] = [
    new TorusGeometry(0.07, 0.03, 8, 18),
    new CapsuleGeometry(0.035, 0.12, 4, 10),
    new RoundedBoxGeometry(0.12, 0.12, 0.12, 2, 0.03),
  ];
  const material = new MeshStandardMaterial({ roughness: 0.35 });
  const color = new Color("#fff");
  const kinds = geometries.map((geometry) => {
    geometry.deleteAttribute("uv");
    const mesh = new InstancedMesh(geometry, material, EACH);
    // Allocate instanceColor up front so compileAsync compiles the tinted shader once.
    for (let index = 0; index < EACH; index += 1) {
      mesh.setColorAt(index, color);
    }
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
    return {
      crumbs: Array.from({ length: EACH }, (): Crumb => ({
        size: 0,
        spin: 0,
        x: 0,
        y: 0,
        z: 0,
      })),
      mesh,
    };
  });
  const place = new Object3D();
  let count = EACH;
  let active = 0;
  let age = LASTS;
  let size = 1;
  let x = 0;
  let y = 0;

  return {
    burst: (at: { size: number; x: number; y: number }, colors: string[]) => {
      if (count === 0) {
        return;
      }
      ({ size, x, y } = at);
      age = 0;
      active = count;
      for (const kind of kinds) {
        kind.mesh.count = active;
        for (let index = 0; index < active; index += 1) {
          const crumb = kind.crumbs[index];
          if (crumb) {
            throwCrumb(crumb, index, active);
          }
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
    flying: () => age < LASTS && active > 0,
    setCount: (each: number) => {
      count = Math.max(0, Math.min(EACH, Math.floor(each)));
      if (active > count) {
        active = count;
      }
      for (const { mesh } of kinds) {
        mesh.count = active;
        if (active === 0) {
          mesh.visible = false;
        }
      }
    },
    step: (seconds: number) => {
      if (age >= LASTS || active === 0) {
        return;
      }
      age += seconds;
      if (age >= LASTS) {
        active = 0;
        for (const { mesh } of kinds) {
          mesh.visible = false;
        }
        return;
      }
      // Thrown hard, then held back by the air.
      const reach = (1 - Math.exp(-age * 2.6)) / 2.6;
      const left = 1 - age / LASTS;
      for (const { crumbs, mesh } of kinds) {
        mesh.visible = true;
        for (let index = 0; index < active; index += 1) {
          const crumb = crumbs[index];
          if (!crumb) {
            continue;
          }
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
