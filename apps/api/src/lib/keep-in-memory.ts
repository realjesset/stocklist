const RETRY_MS = 60 * 1000;

interface KeepOptions {
  /** How old the value may get before a call starts a refresh. */
  freshMs: number;
  /**
   * After a failed first load, fail at once with the same error for a minute instead of
   * loading again on every call. For a value the caller can do without, so that it does not
   * wait for a slow failure each time.
   */
  holdFirstFailure?: boolean;
  /** What is kept, for the log: "the stock list". */
  name: string;
}

/**
 * Keeps what `load` returns in memory.
 *
 * Until a first value has loaded, every call loads, unless `holdFirstFailure` says otherwise,
 * and calls that overlap share one load. After that the value is returned at once, however old
 * it is. A call that finds it older than `freshMs` starts a refresh behind it, and a failed
 * refresh is tried again after a minute. Each failed load is logged once, however many calls it
 * fails.
 */
export const keepInMemory = <T extends object>(
  load: () => Promise<T>,
  { freshMs, holdFirstFailure = false, name }: KeepOptions
) => {
  let value: T | undefined;
  let failure: unknown;
  let refreshAt = 0;
  let loading: Promise<T> | undefined;

  const read = async () => {
    try {
      value = await load();
      refreshAt = Date.now() + freshMs;
      return value;
    } catch (error) {
      failure = error;
      refreshAt = Date.now() + RETRY_MS;
      console.error(
        value
          ? `Could not refresh ${name}, keeping the old one`
          : `Could not load ${name}`,
        error
      );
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
    } catch {
      // Logged by `read`. The old value stays.
    }
  };

  return async (): Promise<T> => {
    if (!value) {
      if (holdFirstFailure && Date.now() < refreshAt) {
        throw failure;
      }
      return await refresh();
    }
    if (Date.now() >= refreshAt && !loading) {
      void refreshBehind();
    }
    return value;
  };
};
