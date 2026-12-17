import { defineConfig } from "vite";

// Use the repository path on GitHub Pages and "/" for local development.
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/rose117/" : "/",
}));
