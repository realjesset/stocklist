import { useQuery } from "@tanstack/react-query";

import { searchQuery } from "@/lib/api/queries";
import type { Stock } from "@/lib/api/queries";
import { useSettled } from "@/lib/use-settled";

/** Letters closer together than this are one request. */
const SETTLE_MS = 100;

export interface Results {
  /** The text without the spaces around it. */
  asked: string;
  failed: boolean;
  /** The stocks are those for this very text. */
  isFresh: boolean;
  isOffline: boolean;
  onRetry: () => void;
  stocks: readonly Stock[] | undefined;
  /** How many there are, which can be more than `stocks` has. */
  total: number;
}

/** What fits the text. Until that is known, it is what fitted the text before. */
export const useResults = (text: string): Results => {
  const asked = text.trim();
  const settled = useSettled(asked, SETTLE_MS);
  const { data, isError, isPaused, isPlaceholderData, refetch } = useQuery(
    searchQuery(settled)
  );
  const isCurrent = settled === asked;

  return {
    asked,
    failed: isCurrent && isError,
    isFresh: isCurrent && data !== undefined && !isPlaceholderData,
    isOffline: isCurrent && isPaused,
    onRetry: () => {
      void refetch();
    },
    stocks: data?.stocks,
    total: data?.total ?? 0,
  };
};
