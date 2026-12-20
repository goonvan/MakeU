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
import { gzipSync } from "node:zlib";
import { readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
const assets = {};
for (const [name, path] of Object.entries({
  vision: "wasm/vision_wasm_internal.wasm",
  face: "face.task",
})) {
  const bytes = gzipSync(readFileSync("dist/" + path), { level: 9 });
  const hash = createHash("sha256").update(bytes).digest("hex").slice(0, 12);
  const pieces = [];
  for (let start = 0; start < bytes.length; start += 524288) {
    const chunk = bytes.subarray(start, start + 524288);
    const filename = name + "-" + hash + "-" + pieces.length + ".bin";
    writeFileSync("dist/" + filename, chunk);
    pieces.push([filename, chunk.length]);
  }
  assets[name] = pieces;
}
await build({
  entryPoints: ["app/start.jsx"],
  bundle: true,
  loader: { ".js": "jsx" },
  jsx: "automatic",
  minify: true,
  define: {
    __API__: JSON.stringify(process.env.MAKEU_PUBLIC_ENDPOINT || ""),
    __ASSETS__: JSON.stringify(assets),
    "process.env.NODE_ENV": '"production"',
  },
  outfile: "dist/site.js",
});
