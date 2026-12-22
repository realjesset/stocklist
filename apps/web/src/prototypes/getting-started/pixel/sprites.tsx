import { cn } from "cn";

/* Pixel art, one character per pixel. Every row of a sprite is as long as the others. */

const CATEGORY_SPRITES: Record<string, string> = {
  ai: `
.....##.....
.....##.....
..########..
.#........#.
.#.##..##.#.
##.##..##.##
##........##
.#........#.
.#.######.#.
.#........#.
..########..`,
  chips: `
...#.##.#...
...#.##.#...
..########..
###......###
..#.####.#..
###.####.###
###.####.###
..#.####.#..
###......###
..########..
...#.##.#...
...#.##.#...`,
  cybersecurity: `
....####....
...##..##...
..##....##..
..##....##..
.##########.
.##########.
.####..####.
.####..####.
.####..####.
.##########.
.##########.`,
  healthcare: `
....####....
....####....
....####....
....####....
############
############
############
############
....####....
....####....
....####....
....####....`,
  finance: `
.....##.....
...######...
.##########.
############
............
..##.##.##..
..##.##.##..
..##.##.##..
..##.##.##..
............
.##########.
############`,
  "everyday-brands": `
....####....
...#....#...
...#....#...
.##########.
.##.####.##.
.##.####.##.
.##.####.##.
.###....###.
.##########.
.##########.
.##########.`,
  gaming: `
..#......#..
...#....#...
..########..
.##.####.##.
############
############
#.########.#
#.#......#.#
#.#......#.#
...##..##...`,
  defense: `
.....##.....
....####....
....####....
...######...
...##..##...
...##..##...
...######...
..########..
.##########.
.##.####.##.
.#..####..#.
....#..#....`,
  etfs: `
.....##.....
...######...
.##########.
...######...
.#...##...#.
.###....###.
...######...
.#...##...#.
.###....###.
...######...
.....##.....`,
  bonds: `
.##########.
.#........#.
.#.######.#.
.#........#.
.#.######.#.
.#........#.
.#.###.####.
.#.....#####
.#.....#####
.##########.
.......##.##
.......#...#`,
};

const CAT = `
#...#.......
#####.......
#.#.#.....##
#####......#
.#########.#
.##########.
.#########..
.#.#..#.#...`;

const SUN = `
.......#.......
.......#.......
..#.........#..
.....#####.....
....#######....
...#########...
...#########...
##.#########.##
...#########...
...#########...
....#######....
.....#####.....
..#.........#..
.......#.......
.......#.......`;

const MOON = `
.....#####.....
...####........
..####.........
.####..........
.###...........
####...........
####...........
####...........
####...........
####..........#
.####........#.
.#####......##.
..############.
...##########..
.....#####.....`;

const CLOUD = `
.........####.........
.......##....##.......
..####.........#......
.#....#.........###...
#..................##.
#....................#
.####################.`;

const TICK = `
.........#
........##
#......##.
##....##..
.##..##...
..####....
...##.....`;

const COIL = `
..###....###....###....###..
.#...#..#...#..#...#..#...#.
.#...#..#...#..#...#..#...#.
.....#..#...#..#...#..#.....
....#....#.#....#.#....#....
.....................#......`;

const rowsOf = (art: string) => art.trim().split("\n");

/** One path with a unit square for every run of filled pixels in a row. */
const pathOf = (rows: readonly string[]) =>
  rows
    .flatMap((row, y) =>
      [...row.matchAll(/#+/gu)].map(
        ({ 0: run, index }) => `M${index} ${y}h${run.length}v1h-${run.length}z`
      )
    )
    .join("");

const Art = ({ art, className }: { art: string; className?: string }) => {
  const rows = rowsOf(art);
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${rows[0]?.length ?? 0} ${rows.length}`}
      fill="currentColor"
      shapeRendering="crispEdges"
      className={cn("shrink-0", className)}
    >
      <path d={pathOf(rows)} />
    </svg>
  );
};

/** The picture that stands for a category. */
export const CategorySprite = ({
  className,
  id,
}: {
  className?: string;
  id: string;
}) => {
  const art = CATEGORY_SPRITES[id];
  return art === undefined ? null : <Art art={art} className={className} />;
};

export const Cat = ({ className }: { className?: string }) => (
  <Art art={CAT} className={className} />
);

/** The sky over the city: the sun or the moon, whichever the mode calls for, and clouds. */
export const Sky = () => (
  <div
    aria-hidden="true"
    className="pointer-events-none absolute inset-x-0 top-0 hidden h-80 lg:block"
  >
    <Art
      art={SUN}
      className="absolute top-14 right-[14%] h-20 w-20 text-(--dither-accent) dark:hidden"
    />
    <Art
      art={MOON}
      className="absolute top-14 right-[14%] hidden h-20 w-20 text-(--dither-accent) dark:block"
    />
    <Art
      art={CLOUD}
      className="absolute top-24 right-[28%] h-9 w-28 text-muted-foreground"
    />
    <Art
      art={CLOUD}
      className="absolute top-12 left-1/2 h-7 w-22 text-muted-foreground opacity-60"
    />
  </div>
);

export const PixelTick = ({ className }: { className?: string }) => (
  <Art art={TICK} className={className} />
);

export const Coil = ({ className }: { className?: string }) => (
  <Art art={COIL} className={className} />
);
