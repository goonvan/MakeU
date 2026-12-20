import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { makeup } from "./makeup.mjs";

const types = {
  ".html": "text/html; charset=utf-8", ".js": "text/javascript",
  ".css": "text/css", ".webp": "image/webp", ".txt": "text/plain",
  ".bin": "application/octet-stream", ".task": "application/octet-stream",
  ".wasm": "application/wasm",
};
const server = createServer(async (req, res) => {
  const path = req.url.split("?")[0];
  if (path === "/api/makeup" || path === "/health") return makeup(req, res);
  const file = path === "/" ? "/index.html" : path;
  const type = types[extname(file)];
  if (!["HEAD", "GET"].includes(req.method) || !type ||
      !/^\/(wasm\/)?[\w-]+\.[a-z]+$/.test(file))
    return res.writeHead(404).end();
  try {
    const bytes = await readFile(new URL("./dist" + file, import.meta.url));
    res.writeHead(200, {
      "Content-Type": type, "Content-Length": bytes.length,
      "X-Content-Type-Options": "nosniff",
      "Cache-Control": file.endsWith(".bin") ? "public,max-age=31536000,immutable" : "no-cache",
    });
    res.end(req.method === "HEAD" ? undefined : bytes);
  } catch { res.writeHead(404).end(); }
});
server.requestTimeout = 30000;
server.listen(Number(process.env.PORT || 9000), "0.0.0.0");
