import { QueryClient } from "@tanstack/react-query";
import { TreatyQueryError } from "treaty-query";

const RETRIES = 2;

/** What holds for every request, unless its entry in `queries.ts` says otherwise. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Keeps data a loader just fetched from being fetched again when its component mounts.
      staleTime: 30_000,
      // What the API turned down, such as a wrong symbol, it would turn down again.
      retry: (failures, error) =>
        failures < RETRIES &&
        !(error instanceof TreatyQueryError && error.status < 500),
    },
  },
});
