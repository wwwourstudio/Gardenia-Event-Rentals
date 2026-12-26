import { defineConfig } from "vite"
import react from "@vitejs/plugin-react"
import tailwindcss from "@tailwindcss/vite"
import path from "path"
import deployment from "./client/lib/deployment-config.json"
import developerConfig from "../../firebase-applet-config.json"
import { assertPreviewBuild } from "./client/lib/deployment-resolver"

// A non-null client release must not start with unqualified owner storage.
// Do this on both build and developer-server startup, before SDK initialization.
assertPreviewBuild(deployment, developerConfig)

// Pre-bundle deps at startup so Vite doesn't re-run esbuild mid-session when
// the agent writes code that imports a new lib — the re-optimize bumps the
// deps hash and 404s chunks the iframe just loaded → white screen.
//
// `entries` tells Vite's scanner to also crawl @vibe/ui's source tree during
// startup, so every Radix/clsx/etc. import inside the workspace package gets
// discovered and pre-bundled before the iframe ever mounts.
//
// `include` only lists deps that live in apps/vite/node_modules (direct deps
// of apps/vite/package.json). Workspace sub-deps (clsx, radix-*, vaul, cmdk,
// react-hook-form, etc.) are reached via the @vibe/ui entries crawl above.
export default defineConfig({
  // Absolute so the router basename and asset URLs resolve on deep links.
  // Publish and HTML export pass their own base.
  base: "/",
  cacheDir: path.resolve(__dirname, "../../node_modules/.vite"),
  build: {
    outDir: path.resolve(__dirname, "../../dist"),
    emptyOutDir: true,
  },
  plugins: [react(), tailwindcss()],
  resolve: {
    dedupe: ["react", "react-dom"],
    alias: {
      "@": path.resolve(__dirname, "./client"),
    },
  },
  optimizeDeps: {
    entries: [
      "index.html",
      "client/**/*.{ts,tsx}",
      "../../packages/ui/src/**/*.{ts,tsx}",
    ],
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react-router-dom",
      "framer-motion",
      "lucide-react",
      "next-themes",
      "sonner",
      "zod",
    ],
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: true,
    port: 3000,
    hmr: process.env.DISABLE_HMR !== "true" ? { overlay: false } : false,
    watch: process.env.DISABLE_HMR === "true" ? null : {},
  },
})
