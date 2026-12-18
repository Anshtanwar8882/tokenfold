import { defineConfig } from "vite";
export default defineConfig({
  server: {
    proxy: { "/r": "http://127.0.0.1:4180", "/api": "http://127.0.0.1:4180" },
  },
  preview: {
    proxy: { "/r": "http://127.0.0.1:4180", "/api": "http://127.0.0.1:4180" },
  },
});
