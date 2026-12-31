import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@Client": path.resolve(__dirname, "src/Client"),
      "@client": path.resolve(__dirname, "src/Client"),
      "@shared": path.resolve(__dirname, "../shared"),
    },
  },
  server: {
    host: true,
  },
  build: {
    outDir: path.resolve(__dirname, "../../build/web"),
    emptyOutDir: true,
  },
});
