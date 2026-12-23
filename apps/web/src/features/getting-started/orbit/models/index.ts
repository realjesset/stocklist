import { Box3, Group, Mesh, Vector3 } from "three";
import type { Object3D } from "three";

import { certificate, coins, fund } from "./investments";
import { cup, gamepad, heart } from "./lifestyle";
import { planet, rocket } from "./space";
import { lock, processor, robot } from "./technology";

export interface Model {
  /** Centred on the origin, front towards +Z, up +Y. */
  group: Group;
  /** Time in seconds, energy from 0 at rest to 1 when picked. */
  animate?: (time: number, energy: number) => void;
}

const builders: Record<string, () => Model> = {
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

const isMesh = (part: Object3D): part is Mesh => part instanceof Mesh;

// Fit the actual surface. A box diagonal leaves too much space around curved parts.
export const createModel = (id: string): Model => {
  const build = Object.hasOwn(builders, id) ? builders[id] : undefined;
  const { group: body, animate } = (build ?? planet)();
  const centre = new Box3().setFromObject(body, true).getCenter(new Vector3());
  const vertex = new Vector3();
  let radiusSquared = 0;
  body.traverse((part) => {
    if (isMesh(part)) {
      const positions = part.geometry.getAttribute("position");
      for (let i = 0; i < positions.count; i += 1) {
        vertex.fromBufferAttribute(positions, i).applyMatrix4(part.matrixWorld);
        radiusSquared = Math.max(
          radiusSquared,
          vertex.distanceToSquared(centre)
        );
      }
    }
  });
  const scale = 0.995 / Math.sqrt(radiusSquared);
  body.scale.multiplyScalar(scale);
  body.position.sub(centre).multiplyScalar(scale);
  const group = new Group();
  group.add(body);
  return { animate, group };
};
