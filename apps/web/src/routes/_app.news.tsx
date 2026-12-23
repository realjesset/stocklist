import { createFileRoute } from "@tanstack/react-router";

import { News } from "@/features/news";
import { warmNews } from "@/features/news/feed";

export const Route = createFileRoute("/_app/news")({
  // Nothing waits for this: the page shows what has loaded.
  loader: ({ context: { queryClient } }) => {
    void warmNews(queryClient);
  },
  component: News,
});
