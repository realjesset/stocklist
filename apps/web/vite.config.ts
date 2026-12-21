import { devtools } from '@tanstack/devtools-vite'
import tailwindcss from '@tailwindcss/vite'
import { tanstackRouter } from '@tanstack/router-plugin/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    // Must be first. Strips the devtools from production builds.
    devtools(),
    // Must run before the React plugin so generated routes are transformed.
    tanstackRouter({ target: 'react', autoCodeSplitting: true }),
    react(),
    tailwindcss(),
  ],
  // Resolves the `@/*` alias from tsconfig.json `paths`.
  resolve: { tsconfigPaths: true },
  // The browser calls the API on the web origin; dev forwards it to the API server.
  server: { proxy: { '/api': 'http://localhost:3000' } },
})
