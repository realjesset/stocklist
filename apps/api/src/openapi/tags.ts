/**
 * Single registry of OpenAPI tags. Modules reference `tags.<key>.name` so every
 * operation's tag is declared (with a description) in the document.
 */
export const tags = {
  health: {
    name: "Health",
    description: "Service liveness and runtime status.",
  },
};
