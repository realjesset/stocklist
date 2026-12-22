import { defineConfig } from "oxlint";
import core from "ultracite/oxlint/core";
import react from "ultracite/oxlint/react";
import tanstack from "ultracite/oxlint/tanstack";

export default defineConfig({
  env: core.env,
  extends: [core, react, tanstack],
  ignorePatterns: core.ignorePatterns,
  options: { typeAware: true },
  overrides: [
    {
      // shadcn/ui registry output. `shadcn add` writes function declarations and
      // func-style has no autofix, so every added component would need a hand rewrite.
      files: ["apps/web/src/components/ui/**"],
      rules: { "func-style": "off" },
    },
  ],
});
