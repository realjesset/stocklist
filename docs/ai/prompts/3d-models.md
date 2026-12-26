# Target

Repo checkout: <worktree> (git worktree, branch experiment/orbit-picker). You create files ONLY under apps/web/src/features/getting-started/orbit/models/ . Touch nothing else: another engineer is editing the rest of this checkout right now. No git commands that write. `three` and `@types/three` 0.188 are already installed.

# What it is for

A stock app's category picker: a 3D carousel. One object sits large in the middle (about 500 px tall on a desktop, 280 px on a phone), its neighbours are small (about 110 px) on cream rounded tiles. The look: chunky, toy-like, glossy vinyl/clay designer objects. Professional and polished, but funky and a bit wonky: exaggerated proportions, fat bevels, slight asymmetry, one surprising detail each. NOT pixelated, not low-poly, not flat icons. Silhouettes must read at 110 px.

# Contract

`models/index.ts` exports exactly:

```ts
import type { Group } from "three";
export interface Model {
  /** Centred on the origin, fits a sphere of radius 1 (fill it: largest extent about 1.9), front towards +Z, up +Y. */
  group: Group;
  /** Called every frame. `time` in seconds, `energy` 0 at rest to 1 just after it was picked. Moves inner parts only, never `group` itself. */
  animate?: (time: number, energy: number) => void;
}
/** An unknown id gets a generic but good-looking object. */
export const createModel: (id: string) => Model;
```

Ids and ideas (improve on them):

- ai: a friendly robot head or orb with orbiting ring, blinking eyes
- chips: fat processor with gold legs, glowing die, tiny city of blocks on it
- cybersecurity: chubby padlock; the shackle hops with energy
- healthcare: capsule pill and/or puffy heart that beats
- finance: coin stack or a wonky little bank with fat columns
- everyday-brands: sneaker, or a takeaway cup / shopping bag with a face-free character
- gaming: chunky game controller, sticks that wiggle
- defense ("Space and defense"): stubby rocket, flame flickers with energy
- etfs: a basket or stacked pie/donut whose segments spread apart with energy
- bonds: a rolled certificate with ribbon and wax seal

# Constraints

- Procedural only: geometry from three core, plus three/addons RoundedBoxGeometry etc. if useful. No textures from files, no network, no text rendering. Import by name from "three" (tree shaking).
- MeshStandardMaterial or MeshPhysicalMaterial (clearcoat is welcome). NO transmission, NO InstancedMesh, NO SkinnedMesh, NO custom shaders or onBeforeCompile, NO lights, NO shadows config: the scene injects a jelly deformation into the materials of every Mesh and brings its own environment map and lights.
- Because of that deformation: never share a material between two models, and give long parts enough height segments to bend.
- Per model at most about 15k triangles and about 25 meshes. Reuse geometry and materials within a model.
- Vivid but tasteful colours, 3 to 4 per object, that stand out from cream (#F3EFE4), and both from pastel and from very dark backgrounds.
- No per-frame allocation in `animate`; it must be a pure function of its arguments, no accumulated state.
- One file per model or a few per file, small shared helper file is fine.

# Code rules

TypeScript strict. Arrow functions, no `any`, no type assertions, no lint disables. Comments short and only for what is not obvious.

# Done when

From the repo root: `bunx ultracite fix apps/web/src/features/getting-started/orbit/models` then `bunx ultracite check apps/web/src/features/getting-started/orbit/models` is clean, and `cd apps/web && bunx tsc --noEmit -p . 2>&1 | grep orbit/models` prints nothing (errors in other files belong to the other engineer). Also run a small throwaway script outside the repo's src that builds every id and prints its bounding sphere radius, bounding box centre, mesh count and triangle count; fix whatever is outside the contract, and delete the script. Do not render or start dev servers; the coordinator reviews the look in the browser. Report: files, the table of measurements, check results.
