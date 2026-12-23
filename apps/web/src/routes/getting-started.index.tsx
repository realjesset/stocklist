import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/getting-started/")({
  beforeLoad: () => {
    redirect({
      params: { step: "categories" },
      replace: true,
      throw: true,
      to: "/getting-started/$step",
    });
  },
});
