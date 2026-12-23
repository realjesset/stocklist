interface KeepEachOptions {
  /** How old a value may get before it is loaded again. */
  freshMs: number;
  /** The most keys to hold on to. The ones loaded longest ago go first. */
  most: number;
}

interface Kept<T> {
  freshUntil: number;
  /** Undefined for a key that `load` found nothing for. */
  value: Promise<T | undefined>;
}

/**
 * Keeps what `load` returns in memory, for each key by itself.
 *
 * A call loads only the keys that are not there or no longer fresh, all in one go, and waits for
 * the ones that another call is loading. A failed load is not kept.
 */
export const keepEachInMemory = <T>(
  load: (keys: readonly string[]) => Promise<ReadonlyMap<string, T>>,
  { freshMs, most }: KeepEachOptions
) => {
  const kept = new Map<string, Kept<T>>();

  const loadOne = async (
    key: string,
    batch: Promise<ReadonlyMap<string, T>>
  ) => {
    const all = await batch;
    return all.get(key);
  };

  const forgetIfFailed = async (key: string, entry: Kept<T>) => {
    try {
      await entry.value;
    } catch {
      // Whoever asked for it gets the error. By now a later load may have taken its place.
      if (kept.get(key) === entry) {
        kept.delete(key);
      }
    }
  };

  /** `keys` must not repeat. The answer leaves out those that nothing was found for. */
  return async (keys: readonly string[]): Promise<Map<string, T>> => {
    const now = Date.now();
    const missing = keys.filter(
      (key) => (kept.get(key)?.freshUntil ?? 0) <= now
    );
    if (missing.length > 0) {
      const batch = load(missing);
      for (const key of missing) {
        const entry = { freshUntil: now + freshMs, value: loadOne(key, batch) };
        // Taken out first, so that the map stays in the order things were loaded in.
        kept.delete(key);
        kept.set(key, entry);
        void forgetIfFailed(key, entry);
      }
    }
    const asked = keys.map((key) => ({ key, value: kept.get(key)?.value }));
    for (const key of kept.keys()) {
      if (kept.size <= most) {
        break;
      }
      kept.delete(key);
    }

    const found = new Map<string, T>();
    await Promise.all(
      asked.map(async ({ key, value }) => {
        const loaded = await value;
        if (loaded !== undefined) {
          found.set(key, loaded);
        }
      })
    );
    return found;
  };
};
