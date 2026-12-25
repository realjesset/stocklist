import { Group, Mesh, MeshStandardMaterial } from "three";

import { Spring } from "@/lib/spring";
import type { Mode } from "@/lib/theme/store";

import { makeJelly } from "./jelly";
import { TILE, lookOf } from "./looks";
import { createModel } from "./models";
import { flat, flowerGeometry, tickGeometry, tileGeometry } from "./pieces";

/* A category on the wheel: its object, the tile that it sits on, and what it is up to. */

/** Size of the badge on the tile of a picked category. */
const BADGE = 0.46;

/** What all the tiles are made from. */
export const createShapes = () => ({
  flower: flowerGeometry(),
  tick: tickGeometry(),
  tile: tileGeometry(),
});

export const createItem = (
  id: string,
  index: number,
  shapes: ReturnType<typeof createShapes>
) => {
  const model = createModel(id);
  const jelly = makeJelly(model.group);
  const tile = new Group();
  const face = new MeshStandardMaterial({ color: TILE, roughness: 0.55 });
  tile.add(new Mesh(shapes.tile, face));
  const badge = new Group();
  const badgeMaterial = flat("#fff");
  const tickMaterial = flat("#fff");
  const mark = new Mesh(shapes.tick, tickMaterial);
  mark.position.z = 0.02;
  badge.add(new Mesh(shapes.flower, badgeMaterial), mark);
  badge.position.set(1.02, 1.02, 0.5);
  tile.add(badge);
  const badgeSize = new Spring(0, 320, 14);
  const hop = new Spring(0, 170, 11);
  const squash = new Spring(1, 260, 9);
  const twist = new Spring(0, 150, 6.5);
  return {
    badge,
    badgeMaterial,
    badgeSize,
    /** What the model's own motion goes by. It stands still where nothing moves by itself. */
    clock: 0,
    /** Runs from 1 to nothing after a pick. */
    energy: 0,
    face,
    hop,
    id,
    index,
    jelly,
    model,
    /** Runs from 1 to nothing after an unpick. */
    refusal: 0,
    springs: [badgeSize, hop, squash, twist],
    squash,
    tickMaterial,
    tile,
    twist,
  };
};

export type Item = ReturnType<typeof createItem>;

/** Puts the pick and the mode on its tile. */
export const showPick = (item: Item, on: boolean, mode: Mode) => {
  const look = lookOf(item.id, mode);
  item.face.color.set(on ? look.disc : TILE);
  item.badgeMaterial.color.set(look.pop);
  item.tickMaterial.color.set(look.onPop);
  item.badgeSize.target = on ? BADGE : 0;
};

/** It was picked: pressed flat, then up in the air with a twist. */
export const cheer = (item: Item) => {
  item.squash.velocity = -9;
  item.hop.velocity = 4;
  item.twist.velocity = 13;
  item.energy = 1;
  item.refusal = 0;
};

/** It was dropped, and shakes its head. */
export const refuse = (item: Item) => {
  item.squash.velocity = 3.5;
  item.energy = 0;
  item.refusal = 1;
};

export const isBusy = ({ energy, refusal, springs }: Item) =>
  energy > 0 || refusal > 0 || springs.some((spring) => spring.moves());
