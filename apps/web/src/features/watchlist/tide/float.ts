/*
 * Where every stock floats. The waterline is no change at all: what went up is in the sky and
 * what went down is under water, further from the line the further it moved. Nothing overlaps.
 * All lengths are in pixels, from the top left of the scene.
 */

export interface Floating {
  /** As a fraction. Null when it is not known, undefined while it loads: both lie on the water. */
  change: number | null | undefined;
  symbol: string;
}

export interface Scene {
  height: number;
  /** The text size that everything else is a multiple of. */
  rem: number;
  width: number;
}

export interface Place {
  /** The middle of its top edge. */
  x: number;
  y: number;
}

export interface Tide {
  /** More than the scene has when there are too many to fit in it. */
  height: number;
  line: number;
  /** The width of a logo, in rem. 0 when there is only room for the labels. */
  logo: number;
  places: ReadonlyMap<string, Place>;
  /**
   * Heights with a round number: up there, a stock stands on it, and under water it hangs.
   * None when they are stacked.
   */
  rungs: readonly { change: number; y: number }[];
  /** Too many to be at their own heights: they are in rows, the ones that moved most furthest. */
  stacked: boolean;
  /** The average, which floats among them if there is room. */
  sun: Place | undefined;
}

/** Widths of a logo, in rem, from the largest that is tried to none at all. */
const LOGOS = [5.5, 5, 4.5, 4, 3.5, 3] as const;
/** What the label takes: its width, its height, and how much of that lies over the logo. */
const LABEL = { height: 2.75, over: 0.875, width: 4 };
export const SUN = 5.25;
const GAP = 0.375;
const SIDE = 0.75;
/** On the left, where the heights are written, unless there is no room to lose. */
const MARGIN = 2.75;
/** Kept free at the bottom, for the way between pages and the theme switcher. */
export const FLOOR = 5.75;
/** At most this share of the scene is covered, as long as they can be made smaller. */
const MOST_COVERED = 0.46;
/** A move this small or smaller stays close to the water, even as the largest of the day. */
const CALM = 0.01;
const RUNGS = [0.01, 0.02, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10, 25] as const;
/** Two of them, or one and the water, are no closer than this. */
const RUNG_APART = 2.25;
/** The furthest one is moved from its own height to make room, as a share of its own. */
const MOST_NUDGED = 0.6;
/** From this width on, in rem, there is room for the sun beside the rows. */
const WIDE = 48;
/** Spreads any number of them evenly across, each in the same column for good. */
const GOLDEN = 0.618034;

export const scaleOf = (floating: readonly Floating[]) =>
  Math.max(CALM, ...floating.map(({ change }) => Math.abs(change ?? 0)));

/** From -1 on the bottom to 1 at the top. The root keeps one wild stock from flattening the rest. */
export const reachOf = (change: Floating["change"], most: number) =>
  Math.sign(change ?? 0) * Math.sqrt(Math.min(1, Math.abs(change ?? 0) / most));

interface Box {
  height: number;
  left: number;
  top: number;
  width: number;
}

const touches = (a: Box, b: Box) =>
  a.left < b.left + b.width &&
  b.left < a.left + a.width &&
  a.top < b.top + b.height &&
  b.top < a.top + a.height;

/** The numbers from `low` to `high`, the closest to `wanted` first. */
const around = (wanted: number, low: number, high: number, step: number) => {
  const from = Math.min(high, Math.max(low, wanted));
  const found = [from];
  for (let away = step; away <= high - low; away += step) {
    if (from - away >= low) {
      found.push(from - away);
    }
    if (from + away <= high) {
      found.push(from + away);
    }
  }
  return found;
};

/** What a stock takes with its label, in rem. */
export const sizeOf = (logo: number) => ({
  height: logo === 0 ? LABEL.height : logo + LABEL.height - LABEL.over,
  width: Math.max(logo, LABEL.width),
});

interface Item {
  column: number;
  /** With the gap around it, in pixels. */
  height: number;
  reach: number;
  width: number;
}

/**
 * From where to where the top edge of something this high can be, going by its side. The ones in
 * the sky reach a little into the water, as something that floats on it does.
 */
const waysOf = (
  height: number,
  under: boolean,
  scene: Scene,
  line: number
) => ({
  far: under ? scene.height - FLOOR * scene.rem - height : 0,
  near: under ? line + GAP * 2 * scene.rem : line + GAP * scene.rem - height,
});

/** The first corner at which a box of this size is clear of the others. */
const clearOf = (
  taken: readonly Box[],
  size: Pick<Box, "height" | "width">,
  tops: readonly number[],
  lefts: readonly number[]
): Box | undefined => {
  for (const top of tops) {
    for (const left of lefts) {
      const box = { ...size, left, top };
      if (!taken.some((other) => touches(box, other))) {
        return box;
      }
    }
  }
  return undefined;
};

const placeOf = ({ left, top, width }: Box, rem: number): Place => ({
  x: Math.round(left + width / 2),
  y: Math.round(top + (GAP * rem) / 2),
});

/** Puts each at its height, or next to nothing from it. Gives up when there is no room there. */
const pack = (
  items: readonly Item[],
  scene: Scene,
  line: number
): readonly Place[] | undefined => {
  const taken: Box[] = [];
  const side = MARGIN * scene.rem;

  for (const { column, height, reach, width } of items) {
    const { far, near } = waysOf(height, reach < 0, scene, line);
    const right = scene.width - SIDE * scene.rem - width;
    if ((reach < 0 ? far < near : near < far) || right < side) {
      return undefined;
    }
    const wanted = near + (far - near) * Math.abs(reach);
    const nudge = height * MOST_NUDGED;
    const found = clearOf(
      taken,
      { height, width },
      around(
        wanted,
        Math.max(Math.min(far, near), wanted - nudge),
        Math.min(Math.max(far, near), wanted + nudge),
        scene.rem / 2
      ),
      around(side + (right - side) * column, side, right, width / 4)
    );
    if (!found) {
      return undefined;
    }
    taken.push(found);
  }
  return taken.map((box) => placeOf(box, scene.rem));
};

/**
 * The row of each, counted from the water, for reaches from the smallest to the largest. None is
 * in a row closer to the water than one that moved less.
 */
const rowsOf = (reaches: readonly number[], rows: number, columns: number) => {
  let row = 0;
  let held = 0;
  const outward = reaches.map((reach) => {
    const wanted = Math.round(reach * (rows - 1));
    if (wanted > row || held === columns) {
      row = Math.max(wanted, row + (held === columns ? 1 : 0));
      held = 0;
    }
    held += 1;
    return row;
  });
  // Those that ran out at the end go back towards the water, and push the ones before them.
  row = rows - 1;
  held = 0;
  return outward
    .toReversed()
    .map((wanted) => {
      if (wanted < row || held === columns) {
        row = Math.min(wanted, row - (held === columns ? 1 : 0));
        held = 0;
      }
      held += 1;
      return row;
    })
    .toReversed();
};

/** In rows and columns, or nothing when they do not all fit. */
const stack = (
  items: readonly Item[],
  scene: Scene,
  line: number,
  right: number
): readonly Place[] | undefined => {
  const side = SIDE * scene.rem;
  const places = new Map<Item, Place>();
  for (const under of [false, true]) {
    const some = items
      .filter(({ reach }) => reach < 0 === under)
      .toSorted((a, b) => Math.abs(a.reach) - Math.abs(b.reach));
    const [first] = some;
    if (first) {
      const { height, width } = first;
      const { far, near } = waysOf(height, under, scene, line);
      const rows = Math.floor((under ? far - near : near - far) / height) + 1;
      const columns = Math.floor((right - side) / width);
      if (rows < 1 || columns < 1 || some.length > rows * columns) {
        return undefined;
      }
      const step = columns === 1 ? 0 : (right - side - width) / (columns - 1);
      const taken = new Set<string>();
      const own = rowsOf(
        some.map(({ reach }) => Math.abs(reach)),
        rows,
        columns
      );
      for (const [index, item] of some.entries()) {
        const row = own[index] ?? 0;
        const wanted = item.column * (columns - 1);
        const column = around(Math.round(wanted), 0, columns - 1, 1).find(
          (other) => !taken.has(`${row} ${other}`)
        );
        if (column === undefined) {
          return undefined;
        }
        taken.add(`${row} ${column}`);
        const top = near + (under ? 1 : -1) * row * height;
        const left = side + column * step;
        places.set(item, placeOf({ height, left, top, width }, scene.rem));
      }
    }
  }
  return items.flatMap((item) => places.get(item) ?? []);
};

/**
 * The more of them are down, the higher the water. However few there are on a side, it has the
 * depth to tell a small move from a large one.
 */
const lineOf = (
  floating: readonly Floating[],
  { height, rem }: Scene,
  size: number
) => {
  const under = floating.filter(({ change }) => (change ?? 0) < 0).length;
  const over = floating.length - under;
  const room = height - FLOOR * rem;
  const least = (count: number) =>
    Math.max(room * 0.2, count === 0 ? 0 : Math.min(room * 0.4, size * 2));
  const share = floating.length === 0 ? 0.5 : over / floating.length;
  return Math.round(
    Math.min(room - least(under), Math.max(least(over), room * share))
  );
};

const rungsOf = (
  most: number,
  height: number,
  scene: Scene,
  line: number
): Tide["rungs"] => {
  const half = (GAP * scene.rem) / 2;
  const apart = RUNG_APART * scene.rem;
  return [1, -1].flatMap((sign) => {
    const { far, near } = waysOf(height, sign < 0, scene, line);
    // The same edge as the one that is on the water without a change.
    const edge = sign < 0 ? half : height - half;
    let last = near;
    return RUNGS.flatMap((size) => {
      const top = near + (far - near) * reachOf(size, most);
      if (size > most || Math.abs(top - last) < apart) {
        return [];
      }
      last = top;
      return [{ change: size * sign, y: Math.round(top + edge) }];
    });
  });
};

const named = (
  stocks: readonly { symbol: string }[],
  places: readonly Place[]
) =>
  new Map(
    stocks.flatMap(({ symbol }, index) => {
      const place = places[index];
      return place ? [[symbol, place] as const] : [];
    })
  );

/** `floating` in an order that stays: it decides who is in which column. */
export const settle = (
  floating: readonly Floating[],
  average: Floating["change"],
  scene: Scene
): Tide => {
  const { rem } = scene;
  const most = scaleOf(floating);
  const stocks = floating
    .map(({ change, symbol }, index) => ({
      column: ((index + 1) * GOLDEN) % 1,
      reach: reachOf(change, most),
      symbol,
    }))
    .toSorted((a, b) => Math.abs(b.reach) - Math.abs(a.reach));
  const sun = {
    column: 1,
    height: (SUN + GAP) * rem,
    reach: reachOf(average, most),
    width: (SUN + GAP) * rem,
  };
  const room = scene.width * (scene.height - FLOOR * rem);
  const measured = (logo: number) => {
    const size = sizeOf(logo);
    const height = (size.height + GAP) * rem;
    const width = (size.width + GAP) * rem;
    return {
      covered: (stocks.length * height * width) / room,
      height,
      items: stocks.map((stock) => ({ ...stock, height, width })),
      line: lineOf(floating, scene, height),
    };
  };

  for (const logo of LOGOS) {
    const { covered, height, items, line } = measured(logo);
    const [sunny, ...places] =
      (covered <= MOST_COVERED
        ? pack([sun, ...items], scene, line)
        : undefined) ?? [];
    if (sunny) {
      return {
        height: scene.height,
        line,
        logo,
        places: named(stocks, places),
        rungs: rungsOf(most, height, scene, line),
        stacked: false,
        sun: sunny,
      };
    }
  }

  const beside = scene.width >= WIDE * rem;
  const right = scene.width - (SIDE + (beside ? SUN + GAP : 0)) * rem;
  for (const logo of [...LOGOS, 0]) {
    const { items, line } = measured(logo);
    const places = stack(items, scene, line, right);
    if (places) {
      return {
        height: scene.height,
        line,
        logo,
        places: named(stocks, places),
        rungs: [],
        stacked: true,
        sun: beside ? pack([sun], scene, line)?.[0] : undefined,
      };
    }
  }
  // Not even the labels fit: a taller scene, which scrolls.
  return settle(floating, average, {
    ...scene,
    height: scene.height * 1.2 + rem,
    width: Math.max(scene.width, (LABEL.width + GAP + 2 * SIDE) * rem),
  });
};

/** Too little has changed to send everything somewhere else: the figures say it. */
export const isCalm = (
  before: readonly Floating[],
  next: readonly Floating[]
) => {
  if (before.length !== next.length) {
    return false;
  }
  const most = scaleOf(before);
  return before.every(({ change, symbol }, index) => {
    const other = next[index];
    if (other?.symbol !== symbol) {
      return false;
    }
    const was = reachOf(change, most);
    const is = reachOf(other.change, most);
    return (
      was < 0 === is < 0 &&
      ((change ?? null) === null) === ((other.change ?? null) === null) &&
      Math.abs((change ?? 0) - (other.change ?? 0)) <= most * 0.08
    );
  });
};
