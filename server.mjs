import { generate, key, provider } from "./models.mjs";
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const port = Number(process.env.PORT || 3000);
const types = {
  ".js": "text/javascript",
  ".html": "text/html; charset=utf-8",
  ".css": "text/css",
  ".wasm": "application/wasm",
  ".webp": "image/webp",
  ".bin": "application/octet-stream",
  ".task": "application/octet-stream",
  ".txt": "text/plain",
};
let active = false;
export const server = createServer(async (req, res) => {
  const url = req.url.split("?")[0];
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (url === "/api/makeup") {
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Type", "application/json");
    if (req.method === "GET")
      return res.end(JSON.stringify({ enabled: !!key, provider }));
    if (
      !key ||
      req.method !== "POST" ||
      !["localhost", "127.0.0.1"].some(
        (host) =>
          req.headers.origin === "http://" + host + ":" + port &&
          req.headers.host === host + ":" + port,
      ) ||
      req.headers["content-type"] !== "application/json"
    )
      return res.writeHead(403).end();
    if (active) return res.writeHead(429).end();
    active = true;
    try {
      res.end(JSON.stringify(await generate(req)));
    } catch {
      res.writeHead(502).end();
    } finally {
      active = false;
    }
    return;
  }
  const path = url === "/" ? "/index.html" : url;
  if (!/^\/(wasm\/)?[\w.-]+$/.test(path) || !types[extname(path)])
    return res.writeHead(404).end();
  try {
    const file = await readFile("dist" + path);
    res.setHeader("Content-Type", types[extname(path)]);
    res.end(file);
  } catch {
    res.writeHead(404).end();
  }
}).listen(port, "127.0.0.1", () =>
  console.log("MakeU http://127.0.0.1:" + port),
);
