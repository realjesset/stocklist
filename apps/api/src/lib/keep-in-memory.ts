const RETRY_MS = 60 * 1000;

interface KeepOptions {
  /** How old the value may get before a call starts a refresh. */
  freshMs: number;
  /** What is kept, for the log: "the stock list". */
  name: string;
}

/**
 * Keeps what `load` returns in memory.
 *
 * Until a first value has loaded, every call loads, and calls that overlap share one load.
 * After that the value is returned at once, however old it is. A call that finds it older
 * than `freshMs` starts a refresh behind it, and a failed refresh is tried again after a
 * minute.
 */
export const keepInMemory = <T extends object>(
  load: () => Promise<T>,
  { freshMs, name }: KeepOptions
) => {
  let value: T | undefined;
  let refreshAt = 0;
  let loading: Promise<T> | undefined;

  const read = async () => {
    try {
      value = await load();
      refreshAt = Date.now() + freshMs;
      return value;
    } catch (error) {
      refreshAt = Date.now() + RETRY_MS;
      throw error;
    }
  };

  /** Callers that arrive during a load share it. */
  const refresh = async () => {
    loading ??= read().finally(() => {
      loading = undefined;
    });
    return await loading;
  };

  const refreshBehind = async () => {
    try {
      await refresh();
    } catch (error) {
      console.error(`Could not refresh ${name}, keeping the old one`, error);
    }
  };

  return async (): Promise<T> => {
    if (!value) {
      return await refresh();
    }
    if (Date.now() >= refreshAt && !loading) {
      void refreshBehind();
    }
    return value;
  };
};
