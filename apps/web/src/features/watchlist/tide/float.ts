import { shownOf } from "@/lib/stocks/figures";

/*
 * Where every stock floats. The waterline is no change at all: what went up is in the sky and
 * what went down is under water, further from the line the further it moved. Nothing overlaps.
 * All lengths are in pixels, from the top left of the scene.
 */

export interface Floating {
  /** As a fraction. Null when it is not known, undefined while it loads: both lie on the water. */
  change: number | null | undefined;
  /**
   * The side it reads as while `change` is held on the water: 1 for a gain, -1 for a loss. Left
   * out, it is the side of `change`.
   */
  reads?: number;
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

/** What is drawn at its place: the stocks, and the average among them. */
export interface Held {
  average: Floating["change"];
  floating: readonly Floating[];
  /** What the changes are over. Nothing is held from one of these to another. */
  range?: string;
}

export interface Settled {
  /** More than the scene has when there are too many to fit in it. */
  height: number;
  line: number;
  /** The width of a logo, in rem. 0 when there are so many that only the labels are left. */
  logo: number;
  places: ReadonlyMap<string, Place>;
  /**
   * Heights with a round number: up there, a stock stands on it, and under water it hangs. No
   * stock is on the other side of one than its change is. None when they are stacked.
   */
  rungs: readonly { change: number; y: number }[];
  /** Too many to be at their own heights: they are in rows, the ones that moved most furthest. */
  stacked: boolean;
  /** The average, which floats among them if there is room. */
  sun: Place | undefined;
}

/** Widths of a logo, in rem, from the largest that is tried to the smallest. */
const LOGOS = [5.5, 5, 4.5, 4, 3.5, 3] as const;
/** The one in a scene that scrolls: as wide as a label, so a larger one would cost columns. */
const SCROLLED_LOGO = 4;
/**
 * The most that have their logos. More than this are labels alone, in half the height, on every
 * window: a list looks the same wherever it is seen, also where the logos would fit.
 */
const MOST_LOGOS = 80;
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
/** Nothing loses more than all of it. */
const DEEPEST = 1;
/** From here on a move is clearly off the water. A smaller one may only stay where it was. */
const CLEAR = 0.00015;
/** Two of them, or one and the water, are no closer than this. */
const RUNG_APART = 2.25;
/** The furthest one is moved from its own height to make room, as a share of its own. */
const MOST_NUDGED = 0.6;
/** From this width on, in rem, there is room for the sun beside the rows. */
const WIDE = 48;
/** Spreads any number of them evenly across, each in the same column for good. */
const GOLDEN = 0.618034;
/** Of a row or a column: what the sums of lengths that are no whole pixels may be short by. */
const HAIR = 0.001;

export const scaleOf = (floating: readonly Floating[]) =>
  Math.max(CALM, ...floating.map(({ change }) => Math.abs(change ?? 0)));

/**
 * From -1 on the bottom to 1 at the top. The root keeps one wild stock from flattening the rest.
 * It goes by the change as it is shown: what reads 0.00% is on the water, whatever came after.
 */
export const reachOf = (change: Floating["change"], most: number) => {
  const shown = shownOf(change ?? 0);
  return Math.sign(shown) * Math.sqrt(Math.min(1, Math.abs(shown) / most));
};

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
  /** The reaches of the heights it is between, when it is held to them. */
  between?: { high: number; low: number };
  column: number;
  /** With the gap around it, in pixels. */
  height: number;
  reach: number;
  /** 1 over the water, -1 under it, and 0 on it: by its reach, or else by what it reads as. */
  side: number;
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

  for (const { between, column, height, reach, width } of items) {
    const { far, near } = waysOf(height, reach < 0, scene, line);
    // Never past a height with a number on it: the stock would say another change than it has.
    const ends = [between?.low ?? 0, between?.high ?? 1].map(
      (end) => near + (far - near) * end
    );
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
        Math.max(Math.min(...ends), wanted - nudge),
        Math.min(Math.max(...ends), wanted + nudge),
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

/** How high a scene is, and where in it the water begins. */
interface Water {
  height: number;
  line: number;
}

/**
 * In rows and columns, or nothing when they do not all fit. What is on the water takes the rows
 * on both sides of it in turn: no row of them is further up than another is down, as it would be
 * for a gain. One that is held there but reads as a gain or a loss is on the side it reads as.
 * The line goes by how many there are under it, and so does the height of a scene that scrolls.
 */
const stack = (
  items: readonly Item[],
  room: Scene,
  waterFor: (under: number, columns: number) => Water | undefined,
  right: number
): (Water & { places: readonly Place[] }) | undefined => {
  const side = SIDE * room.rem;
  const { height = 0, width = 0 } = items.at(0) ?? {};
  const columns = Math.floor((right - side) / width + HAIR);
  if (columns < 1) {
    const water = items.length === 0 ? waterFor(0, 1) : undefined;
    return water && { ...water, places: [] };
  }
  const sunk = new Set(
    items
      .filter((item) => item.side === 0)
      .filter((_, index) => Math.floor(index / columns) % 2 === 1)
  );
  const isUnder = (item: Item) => item.side < 0 || sunk.has(item);
  const water = waterFor(items.filter(isUnder).length, columns);
  if (!water) {
    return undefined;
  }
  const { line } = water;
  const scene = { ...room, height: water.height };
  const step = columns === 1 ? 0 : (right - side - width) / (columns - 1);
  const places = new Map<Item, Place>();
  for (const under of [false, true]) {
    const some = items
      .filter((item) => isUnder(item) === under)
      .toSorted((a, b) => Math.abs(a.reach) - Math.abs(b.reach));
    const { far, near } = waysOf(height, under, scene, line);
    const rows =
      Math.floor((under ? far - near : near - far) / height + HAIR) + 1;
    if (some.length > Math.max(0, rows) * columns) {
      return undefined;
    }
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
  return { ...water, places: items.flatMap((item) => places.get(item) ?? []) };
};

/**
 * The more of them are down, the higher the water. However few there are on a side, it has the
 * depth to tell a small move from a large one.
 */
const lineOf = (
  under: number,
  all: number,
  { height, rem }: Scene,
  size: number
) => {
  const over = all - under;
  const room = height - FLOOR * rem;
  const least = (count: number) =>
    Math.max(room * 0.2, count === 0 ? 0 : Math.min(room * 0.4, size * 2));
  const share = all === 0 ? 0.5 : over / all;
  return Math.round(
    Math.min(room - least(under), Math.max(least(over), room * share))
  );
};

/**
 * For rows that do not fit around the line where it is wanted, but do on one screen: the line
 * as close to there as they leave it, or nothing when they take more than there is. A side may
 * then have its rows and no more. A sky without a stock is as high as the water over the first
 * row of the sea, which is what the crest takes.
 */
const fitOf = (
  wanted: number,
  under: number,
  all: number,
  columns: number,
  { height, rem }: Scene,
  size: number
): Water | undefined => {
  const rowsFor = (count: number) => Math.ceil(count / columns) * size;
  const least = Math.ceil(
    Math.max(GAP * 2 * rem, rowsFor(all - under) - GAP * rem)
  );
  const most = Math.floor(height - (GAP * 2 + FLOOR) * rem - rowsFor(under));
  return least > most
    ? undefined
    : { height, line: Math.min(most, Math.max(least, wanted)) };
};

/**
 * For a scene that scrolls: as high as its rows take, and never less than what can be seen. A
 * side without a stock has the room of one row, so that there is always a sky and a sea. The
 * side of a sun that is beside the rows has the room for it, however few rows it has.
 */
const tallOf = (
  under: number,
  all: number,
  columns: number,
  { height, rem }: Scene,
  size: number,
  sun: Item | undefined
): Water => {
  const roomFor = (count: number, sea: boolean) =>
    Math.max(
      size,
      sun && sun.reach < 0 === sea ? sun.height : 0,
      Math.ceil(count / columns) * size
    );
  const line = Math.ceil(roomFor(all - under, false) - GAP * rem);
  return {
    height: Math.max(
      height,
      Math.ceil(line + roomFor(under, true) + (GAP * 2 + FLOOR) * rem)
    ),
    line,
  };
};

/**
 * The round changes that get a line, with the reach of each. A side without the room for a stock
 * has none, and the sea has none deeper than a stock can sink.
 */
const marksOf = (most: number, height: number, scene: Scene, line: number) => {
  const half = (GAP * scene.rem) / 2;
  const apart = RUNG_APART * scene.rem;
  return [1, -1].flatMap((sign) => {
    const under = sign < 0;
    const { far, near } = waysOf(height, under, scene, line);
    if (under ? far < near : near < far) {
      return [];
    }
    // The same edge as the one that is on the water without a change.
    const edge = under ? half : height - half;
    let last = near;
    return RUNGS.flatMap((size) => {
      const reach = reachOf(size, most);
      const top = near + (far - near) * reach;
      if (
        size > most ||
        (under && size > DEEPEST) ||
        Math.abs(top - last) < apart
      ) {
        return [];
      }
      last = top;
      return [{ change: size * sign, reach, y: Math.round(top + edge) }];
    });
  });
};

/** The lines that a stock with this reach is between, by their reaches. */
const betweenOf = (
  reach: number,
  marks: readonly { change: number; reach: number }[]
) => {
  const size = Math.abs(reach);
  const reaches = marks
    .filter(({ change }) => change < 0 === reach < 0)
    .map((mark) => mark.reach);
  return {
    high: Math.min(1, ...reaches.filter((other) => other > size)),
    low: Math.max(0, ...reaches.filter((other) => other <= size)),
  };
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
): Settled => {
  const { rem } = scene;
  const most = scaleOf(floating);
  const stocks = floating
    .map(({ change, reads, symbol }, index) => {
      const reach = reachOf(change, most);
      return {
        column: ((index + 1) * GOLDEN) % 1,
        reach,
        side: Math.sign(reach) || (reads ?? 0),
        symbol,
      };
    })
    .toSorted((a, b) => Math.abs(b.reach) - Math.abs(a.reach));
  const high = reachOf(average, most);
  const sun = {
    column: 1,
    height: (SUN + GAP) * rem,
    reach: high,
    side: Math.sign(high),
    width: (SUN + GAP) * rem,
  };
  const room = scene.width * (scene.height - FLOOR * rem);
  const down = stocks.filter(({ reach }) => reach < 0).length;
  const measured = (logo: number) => {
    const size = sizeOf(logo);
    const height = (size.height + GAP) * rem;
    const width = (size.width + GAP) * rem;
    return {
      covered: (stocks.length * height * width) / room,
      height,
      items: stocks.map((stock) => ({ ...stock, height, width })),
      lineFor: (under: number) => lineOf(under, stocks.length, scene, height),
    };
  };

  const bare = stocks.length > MOST_LOGOS;
  for (const logo of bare ? [] : LOGOS) {
    const { covered, height, items, lineFor } = measured(logo);
    const line = lineFor(down);
    const marks = marksOf(most, height, scene, line);
    const [sunny, ...places] =
      (covered <= MOST_COVERED
        ? pack(
            [
              sun,
              ...items.map((item) => ({
                ...item,
                between: betweenOf(item.reach, marks),
              })),
            ],
            scene,
            line
          )
        : undefined) ?? [];
    if (sunny) {
      return {
        height: scene.height,
        line,
        logo,
        places: named(stocks, places),
        rungs: marks.map(({ change, y }) => ({ change, y })),
        stacked: false,
        sun: sunny,
      };
    }
  }

  const beside = scene.width >= WIDE * rem;
  const right = scene.width - (SIDE + (beside ? SUN + GAP : 0)) * rem;
  const inRows = (
    logo: number,
    waterOf: (
      wanted: number,
      under: number,
      columns: number,
      size: number
    ) => Water | undefined
  ): Settled | undefined => {
    const { height, items, lineFor } = measured(logo);
    const stacked = stack(
      items,
      scene,
      (under, columns) => waterOf(lineFor(under), under, columns, height),
      right
    );
    return (
      stacked && {
        height: stacked.height,
        line: stacked.line,
        logo,
        places: named(stocks, stacked.places),
        rungs: [],
        stacked: true,
        sun: beside
          ? pack([sun], { ...scene, height: stacked.height }, stacked.line)?.[0]
          : undefined,
      }
    );
  };
  // First the line where it is wanted, under the largest logo that fits around it. Then any
  // line that leaves them on one screen, and only then a scene that scrolls.
  for (const waterOf of [
    (wanted: number) => ({ height: scene.height, line: wanted }),
    (wanted: number, under: number, columns: number, size: number) =>
      fitOf(wanted, under, stocks.length, columns, scene, size),
  ]) {
    for (const logo of bare ? [0] : LOGOS) {
      const fitted = inRows(logo, waterOf);
      if (fitted) {
        return fitted;
      }
    }
  }
  return (
    inRows(bare ? 0 : SCROLLED_LOGO, (_, under, columns, size) =>
      tallOf(
        under,
        stocks.length,
        columns,
        scene,
        size,
        beside ? sun : undefined
      )
    ) ??
    // Not even one column fits: a wider scene.
    settle(floating, average, {
      ...scene,
      width: Math.max(scene.width + rem, (LABEL.width + GAP + 2 * SIDE) * rem),
    })
  );
};

/** 1 in the sky, -1 under water, and 0 on it: by the change as it is shown. */
const sideOf = (change: Floating["change"]) =>
  Math.sign(shownOf(change ?? 0)) || 0;

const isKnown = (change: Floating["change"]) =>
  change !== null && change !== undefined;

/** How many of the round changes it has reached: another number once it is past a line. */
const bandOf = (change: Floating["change"]) => {
  const size = Math.abs(shownOf(change ?? 0));
  return RUNGS.filter((rung) => rung <= size).length;
};

/**
 * Too little has changed to send everything somewhere else: the figures say it. Never when a
 * stock would be left on the other side of a line than its change is, or of the water than it
 * reads as.
 */
export const isCalm = (before: Held, next: Held) => {
  if (
    before.floating.length !== next.floating.length ||
    sideOf(before.average) !== sideOf(next.average) ||
    isKnown(before.average) !== isKnown(next.average)
  ) {
    return false;
  }
  const most = scaleOf(before.floating);
  return before.floating.every(({ change, reads, symbol }, index) => {
    const other = next.floating[index];
    return (
      other?.symbol === symbol &&
      sideOf(change) === sideOf(other.change) &&
      (reads ?? sideOf(change)) === (other.reads ?? sideOf(other.change)) &&
      bandOf(change) === bandOf(other.change) &&
      isKnown(change) === isKnown(other.change) &&
      Math.abs((change ?? 0) - (other.change ?? 0)) <= most * 0.08
    );
  });
};

/**
 * Where a change is drawn. One that reads 0.00% is on the water. One that is barely off it only
 * stays on a side it was on already: a tick back and forth does not send it through the water.
 */
const steadied = (was: Floating["change"], is: Floating["change"]) => {
  if (!isKnown(is) || !isKnown(was)) {
    return is;
  }
  const side = sideOf(is);
  return side !== 0 && (Math.abs(is ?? 0) >= CLEAR || sideOf(was) === side)
    ? is
    : 0;
};

/**
 * What is drawn at its place after `next` came: `held` itself for as long as too little has
 * changed. The weather and the sun go by its average, so they never disagree about the side.
 * Another range starts from `next` as it is: nothing of the one before says where it belongs.
 */
export const holdOf = (held: Held | undefined, next: Held): Held => {
  if (!held || held.range !== next.range) {
    return next;
  }
  const steady = {
    average: steadied(held.average, next.average),
    floating: next.floating.map(({ change, symbol }, index) => {
      const was = held.floating[index];
      return {
        change: was?.symbol === symbol ? steadied(was.change, change) : change,
        reads: sideOf(change),
        symbol,
      };
    }),
    range: next.range,
  };
  return isCalm(held, steady) ? held : steady;
};

/** Under water on average, as far as it is drawn. */
export const isDown = ({ average }: Held) => sideOf(average) < 0;
