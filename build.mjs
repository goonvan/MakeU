import { build } from "esbuild";
import { cpSync } from "node:fs";
cpSync("public", "dist", {
  recursive: true,
  filter: p => !/wasm|face\.task|mediapipe-license/.test(p),
});
await build({
  entryPoints: ["app/start.jsx"],
  bundle: true,
  external: ["./trends26.webp","./hair18.webp","./men.webp","./men26.webp"],
  loader: { ".js": "jsx" },
  jsx: "automatic",
  minify: true,
  define: {
    __API__: JSON.stringify(process.env.MAKEU_PUBLIC_ENDPOINT || ""),
    __ASSETS__: "{}",
    "process.env.NODE_ENV": '"production"',
  },
  outfile: "dist/site.js",
});
