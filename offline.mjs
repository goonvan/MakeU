import { build } from "esbuild";
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
} from "node:fs";
import { gzipSync } from "node:zlib";
const data = (file) => read(file).toString("base64");
const images = Object.fromEntries(
  ["hero", 0, 1, 2, 3, 4, 5].map((i) => [
    i,
    "data:image/webp;base64," + data("public/" + i + ".webp"),
  ]),
);
const wasm = "node_modules/@mediapipe/tasks-vision/wasm/vision_wasm_internal.";
const assets = {
  vision: gzipSync(read(wasm + "wasm"), { level: 9 }).toString("base64"),
  face: gzipSync(read("public/face.task"), { level: 9 }).toString("base64"),
  loader: data(wasm + "js"),
};
const out = await build({
  entryPoints: ["app/start.jsx"],
  bundle: true,
  minify: true,
  write: false,
  outdir: "offline",
  loader: { ".js": "jsx" },
  jsx: "automatic",
  define: { __API__: JSON.stringify(""), "process.env.NODE_ENV": '"production"', __ASSETS__: "{}" },
  plugins: [
    {
      name: "offline",
      setup(b) {
        b.onLoad({ filter: /Cloud\.jsx$/ }, () => ({
          contents: "export default function Cloud(){return null}",
        }));
        b.onLoad({ filter: /page\.js$/ }, ({ path }) => ({
          loader: "jsx",
          contents: read(path, "utf8")
            .replace('src="./hero.webp"', "src={photos.hero}")
            .replaceAll(
              /src=\{"\.\/" \+ (i|index) \+ "\.webp"\}/g,
              "src={photos[$1]}",
            )
            .replace("首次约 7 MB，加载时可以选照片", "离线模式 · 无需联网")
            .replace(
              "About 7 MB initially. Choose a photo anytime.",
              "Offline mode",
            ),
        }));
        b.onLoad({ filter: /model\.js$/ }, ({ path }) => {
          const s = read(path, "utf8");
          return {
            contents:
              s.slice(0, s.indexOf("async function piece")) +
              read("offline-model.js", "utf8") +
              s.slice(s.indexOf("export function prepare")),
          };
        });
      },
    },
  ],
});
const code = out.outputFiles
  .find((f) => f.path.endsWith(".js"))
  .text.replaceAll(/<\/script/gi, "<\\/script");
const css = out.outputFiles.find((f) => f.path.endsWith(".css")).text;
mkdirSync("offline", { recursive: true });
write(
  "offline/MakeU.html",
  '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; script-src \'unsafe-inline\' \'wasm-unsafe-eval\' blob:; img-src data: blob:; connect-src blob: data:"><title>MakeU</title><style>' +
    css +
    '</style><div id="root">正在打开 MakeU… 请使用支持 JavaScript 的浏览器。</div><script>const photos=' +
    JSON.stringify(images) +
    ",packed=" +
    JSON.stringify(assets) +
    ";" +
    code +
    "</script><!--" +
    read("public/mediapipe-license.txt", "utf8").replaceAll("--", "- -") +
    "--></html>",
);
