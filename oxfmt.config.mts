import { defineConfig } from "oxfmt";
import ultracite from "ultracite/oxfmt";

export default defineConfig({
  ...ultracite,
  sortTailwindcss: {
    ...ultracite.sortTailwindcss,
    // Without the app's stylesheet, classes built on its theme tokens (`bg-primary`,
    // `ring-ring`) are unknown to the sorter and get moved to the front.
    stylesheet: "./apps/web/src/styles.css",
  },
});
