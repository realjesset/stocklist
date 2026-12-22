import tailwindcss from "@tailwindcss/vite";
import { devtools } from "@tanstack/devtools-vite";
import { tanstackRouter } from "@tanstack/router-plugin/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  // The port the API listens on: its own .env files, overridden by the shell's PORT.
  const { PORT = "3000" } = loadEnv(mode, "../api", "PORT");

  return {
    plugins: [
      // Must be first. Strips the devtools from production builds.
      devtools(),
      // Must run before the React plugin so generated routes are transformed.
      tanstackRouter({ target: "react", autoCodeSplitting: true }),
      react(),
      tailwindcss(),
    ],
    // Resolves the `@/*` alias from tsconfig.json `paths`.
    resolve: { tsconfigPaths: true },
    // The browser calls the API on the web origin; dev and preview forward it to the API server.
    // The Host header stays the web origin's, which the API compares with Origin on sockets.
    server: {
      proxy: {
        "^/api(/|$)": { target: `http://localhost:${PORT}`, ws: true },
      },
    },
  };
});
