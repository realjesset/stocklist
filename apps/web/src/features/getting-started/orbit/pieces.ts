import {
  CanvasTexture,
  ExtrudeGeometry,
  Mesh,
  MeshBasicMaterial,
  PMREMGenerator,
  Path,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  Vector2,
} from "three";
import type { WebGLRenderer } from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";

import { TICK } from "./looks";

/* What the carousel is made of, apart from the models: flat shapes, the tile, and the light. */

const LOBES = 12;

/** Draws the flower's outline into a path. */
const outline = <T extends Path>(shape: T, size = 1): T => {
  const points = LOBES * 16;
  for (let index = 0; index <= points; index += 1) {
    const angle = (index / points) * Math.PI * 2;
    // Round lobes with tight creases between them.
    const radius =
      size * (0.88 + 0.12 * Math.abs(Math.cos((angle * LOBES) / 2)) ** 0.8);
    const x = Math.cos(angle) * radius;
    const y = Math.sin(angle) * radius;
    if (index === 0) {
      shape.moveTo(x, y);
    } else {
      shape.lineTo(x, y);
    }
  }
  return shape;
};

export const flowerGeometry = () => new ShapeGeometry(outline(new Shape()));

/** The outline of the flower alone. */
const ringGeometry = () => {
  const ring = outline(new Shape());
  ring.holes.push(outline(new Path(), 0.88));
  return new ShapeGeometry(ring);
};

export const tickGeometry = () =>
  new ShapeGeometry(new Shape(TICK.map(([x, y]) => new Vector2(x, y))));

/** A square with big round corners, soft at the edge. */
export const tileGeometry = () => {
  const half = 1.12;
  const corner = 0.52;
  const shape = new Shape();
  shape.moveTo(-half + corner, -half);
  shape.lineTo(half - corner, -half);
  shape.quadraticCurveTo(half, -half, half, -half + corner);
  shape.lineTo(half, half - corner);
  shape.quadraticCurveTo(half, half, half - corner, half);
  shape.lineTo(-half + corner, half);
  shape.quadraticCurveTo(-half, half, -half, half - corner);
  shape.lineTo(-half, -half + corner);
  shape.quadraticCurveTo(-half, -half, -half + corner, -half);
  return new ExtrudeGeometry(shape, {
    bevelSegments: 5,
    bevelSize: 0.08,
    bevelThickness: 0.08,
    curveSegments: 14,
    depth: 0.12,
  });
};

/** A soft round shadow. Null where there is no canvas to draw it on. */
const shadowTexture = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const context = canvas.getContext("2d");
  if (!context) {
    return null;
  }
  const gradient = context.createRadialGradient(64, 64, 0, 64, 64, 64);
  gradient.addColorStop(0, "rgb(0 0 0 / 0.55)");
  gradient.addColorStop(0.5, "rgb(0 0 0 / 0.2)");
  gradient.addColorStop(1, "rgb(0 0 0 / 0)");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 128, 128);
  return new CanvasTexture(canvas);
};

/** A colour that no light changes: it is the same as in the page's styles. */
export const flat = (color: string) =>
  new MeshBasicMaterial({ color, toneMapped: false });

/** The ring that a pick sends out from under the hero. */
export const createWave = () => {
  const material = flat("#fff");
  material.depthWrite = false;
  material.transparent = true;
  const wave = new Mesh(ringGeometry(), material);
  wave.visible = false;
  return wave;
};

export const createShadow = () =>
  new Mesh(
    new PlaneGeometry(2, 2),
    new MeshBasicMaterial({
      depthWrite: false,
      map: shadowTexture(),
      transparent: true,
    })
  );

/** The room that the objects reflect. It is drawn by the renderer, and lost with its context. */
export const makeSurroundings = (renderer: WebGLRenderer) => {
  const room = new RoomEnvironment();
  const generator = new PMREMGenerator(renderer);
  const surroundings = generator.fromScene(room, 0.03);
  generator.dispose();
  room.dispose();
  return surroundings;
};
