import { QueryClient } from "@tanstack/react-query";
import { TreatyQueryError } from "treaty-query";

const RETRIES = 2;
const TOO_MANY_REQUESTS = 429;

/** What the API turned down, such as a wrong symbol, it would turn down again. */
const isFinal = (error: Error) =>
  error instanceof TreatyQueryError &&
  error.status < 500 &&
  error.status !== TOO_MANY_REQUESTS;

/** What holds for every request, unless its entry in `queries.ts` says otherwise. */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: (failures, error) => failures < RETRIES && !isFinal(error),
      // Keeps data a loader just fetched from being fetched again when its component mounts.
      staleTime: 30_000,
    },
  },
});
