import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import { networkInterfaces } from "node:os";
const ip = process.argv[2];
if (
  !Object.values(networkInterfaces())
    .flat()
    .some((v) => v.address === ip && v.family === "IPv4") ||
  !/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip)
)
  throw Error("Specify the private IPv4 address of your Wi-Fi connection");
const page = readFileSync("offline/MakeU.html");
const path = "/" + randomBytes(16).toString("hex") + "/";
const server = createServer((req, res) => {
  if (req.url !== path || req.method !== "GET") return res.writeHead(404).end();
  res.writeHead(200, {
    "Content-Type": "text/html; charset=utf-8",
    "Content-Length": page.length,
    "Referrer-Policy": "no-referrer",
  });
  res.end(page);
});
server.listen(0, ip, () =>
  console.log("http://" + ip + ":" + server.address().port + path),
);
setTimeout(() => server.close(), 3600000);
