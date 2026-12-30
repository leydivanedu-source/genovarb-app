import path from "node:path";
import tailwindcss from "@tailwindcss/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tsConfigPaths from "vite-tsconfig-paths";

export default defineConfig({
  base: "./",
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  plugins: [tsConfigPaths(), tailwindcss(), viteReact()],
  build: {
    outDir: "android/app/src/main/assets",
    emptyOutDir: true,
    rollupOptions: {
      input: path.resolve(__dirname, "index.android.html"),
    },
  },
});
