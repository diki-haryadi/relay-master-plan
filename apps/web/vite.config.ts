import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "~": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  server: {
    port: 5173,
    // dev: forward API calls to the Go/Huma BFF so the browser stays same-origin
    // (httpOnly session cookie works without CORS). Override with VITE_BFF_URL.
    proxy: {
      "/api": { target: process.env.VITE_BFF_URL || "http://localhost:8080", changeOrigin: true },
      "/healthz": { target: process.env.VITE_BFF_URL || "http://localhost:8080" },
      "/metrics": { target: process.env.VITE_BFF_URL || "http://localhost:8080" },
    },
  },
});
