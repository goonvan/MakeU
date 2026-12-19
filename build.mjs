import { build } from "esbuild";
import { cpSync } from "node:fs";
cpSync("public", "dist", {
  recursive: true,
  filter: (p) => !p.endsWith("wasm"),
});
cpSync("node_modules/@mediapipe/tasks-vision/wasm", "dist/wasm", {
  recursive: true,
  filter: (p) => !p.includes("mask_tracker"),
});
await build({
  entryPoints: ["app/start.jsx"],
  bundle: true,
  loader: { ".js": "jsx" },
  jsx: "automatic",
  minify: true,
  define: { "process.env.NODE_ENV": '"production"' },
  outfile: "dist/site.js",
});
