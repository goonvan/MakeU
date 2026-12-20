import { makeup } from "./makeup.mjs";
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

export const server = createServer(async (req, res) => {
  const url = req.url.split("?")[0];
  res.setHeader("X-Content-Type-Options", "nosniff");
  if (url === "/api/makeup" || url === "/api/account") {
    if (!["localhost:"+port,"127.0.0.1:"+port].includes(req.headers.host))
      return res.writeHead(403).end();
    return makeup(req,res,"http://"+req.headers.host);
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
