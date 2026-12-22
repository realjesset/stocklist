import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/getting-started/")({
  beforeLoad: () => {
    redirect({
      params: { step: "categories" },
      replace: true,
      search: { idea: "city" },
      throw: true,
      to: "/getting-started/$step",
    });
  },
});
