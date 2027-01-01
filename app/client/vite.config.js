import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],

  build: {
    target: "es2016",
  },

  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,

    // Forward browser API requests to the local Express server.
    proxy: {
      "/api": {
        target: "http://127.0.0.1:" + (process.env.WATTWISE_API_PORT || "8000"),
        changeOrigin: true,
      },
    },
  },

  test: {
    environment: "jsdom",
    setupFiles: [
      "./src/test/setup.js",
    ],
    css: true,
  },
});
