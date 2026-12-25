import { useInfiniteQuery } from "@tanstack/react-query";
import type { QueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { newsQuery } from "@/lib/api/queries";
import type { Article } from "@/lib/api/queries";
import { getWatchlist } from "@/lib/watchlist/store";

/* The one place where the news page asks the API for something. */

/** An article, ready to draw. */
export interface Story {
  headline: string;
  id: string;
  /** Null when there is no page to open. */
  link: { site: string; url: string } | null;
  summary: string;
  /** Those of its stocks that are on the watchlist. */
  symbols: readonly string[];
  /** The time of day it came out. */
  time: string;
}

export interface Day {
  isToday: boolean;
  name: string;
  stories: readonly Story[];
}

const clock = new Intl.DateTimeFormat("en-US", { timeStyle: "short" });
const weekday = new Intl.DateTimeFormat("en-US", {
  day: "numeric",
  month: "long",
  weekday: "long",
});

const TODAY = "Today";

const nameOf = (date: Date) => {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) {
    return TODAY;
  }
  return date.toDateString() === yesterday.toDateString()
    ? "Yesterday"
    : weekday.format(date);
};

/** The addresses come from outside: only pages of the web are linked to. */
const linkTo = (url: string | null) => {
  if (url === null || !URL.canParse(url)) {
    return null;
  }
  const { hostname, protocol } = new URL(url);
  return protocol === "https:" || protocol === "http:"
    ? { site: hostname.replace(/^www\./u, ""), url }
    : null;
};

/**
 * By the reader's own calendar, newest first. The provider goes by when an article was last
 * changed, which can be days after it came out.
 */
const daysOf = (
  articles: readonly Article[],
  watched: readonly string[]
): Day[] => {
  const days = new Map<string, Story[]>();
  const inOrder = articles.toSorted((a, b) => b.publishedAt - a.publishedAt);
  for (const article of inOrder) {
    const date = new Date(article.publishedAt);
    const name = nameOf(date);
    const stories = days.get(name) ?? [];
    stories.push({
      headline: article.headline,
      id: article.id,
      link: linkTo(article.url),
      summary: article.summary,
      symbols: article.symbols.filter((symbol) => watched.includes(symbol)),
      time: clock.format(date),
    });
    days.set(name, stories);
  }
  return [...days].map(([name, stories]) => ({
    isToday: name === TODAY,
    name,
    stories,
  }));
};

/** Starts the request before the page is there. It reads the same entry, and shows a failure. */
export const warmNews = async (queryClient: QueryClient) => {
  const { symbols } = getWatchlist();
  if (symbols.length === 0) {
    return;
  }
  try {
    await queryClient.infiniteQuery(newsQuery(symbols));
  } catch {
    // Left to the page.
  }
};

/** With a limit, that is how many come at a time. */
export const useFeed = (symbols: readonly string[], limit?: number) => {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchNextPageError,
    isFetching,
    isLoadingError,
    isRefetchError,
    refetch,
  } = useInfiniteQuery(newsQuery(symbols, limit));
  const days = useMemo(
    () =>
      data === undefined
        ? undefined
        : daysOf(
            data.pages.flatMap(({ articles }) => articles),
            symbols
          ),
    [data, symbols]
  );

  return {
    /** Undefined while they load, and when they did not. */
    days,
    failed: isLoadingError,
    hasMore: hasNextPage,
    /** Also while the pages that are there are asked for again: the next would cut that short. */
    loadingMore: isFetching,
    moreFailed: isFetchNextPageError,
    /** What is there could not be brought up to date. */
    outdated: isRefetchError,
    onMore: () => {
      void fetchNextPage();
    },
    onRetry: () => {
      void refetch();
    },
  };
};
