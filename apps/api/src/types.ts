import type { app } from "./app";

/**
 * Route types for typed clients (Eden Treaty). This file is the package's only
 * entry for other workspaces, so it exports types and no runtime values.
 */
export type App = typeof app;
