import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { generate, key, provider } from "./models.mjs";

const code = Buffer.from(process.env.MAKEU_ACCESS_CODE || "");
if (!key || provider !== "MiniMax" || code.length < 16 ||
    code.toString() === key || code.toString().startsWith("sk-"))
  throw Error("Set a MiniMax key and a separate, random MakeU access code (16+ characters)");
const origin = "https://makeu.top";
let busy = false, next = 0, day = "", used = 0;
export const server = createServer(async (req, res) => {
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const reply = (status, data = {}) => res.writeHead(status, {
    "Content-Type": "application/json",
  }).end(JSON.stringify(data));
  if (req.url === "/health" && req.method === "GET") return reply(200, {ok:true});
  if (req.url !== "/api/makeup" || req.headers.origin !== origin) return reply(403);
  res.setHeader("Access-Control-Allow-Origin", origin);
  if (req.method === "OPTIONS") {
    res.setHeader("Access-Control-Allow-Methods", "POST");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type, X-MakeU-Code");
    return reply(204);
  }
  if (req.method !== "POST" || req.headers["content-type"] !== "application/json")
    return reply(400);
  const supplied = Buffer.from(req.headers["x-makeu-code"] || "");
  if (supplied.length !== code.length || !timingSafeEqual(code, supplied))
    return reply(401);
  if (Number(req.headers["content-length"]) > 6000000) return reply(413);
  const today = new Date().toISOString().slice(0,10);
  if (today !== day) { day = today; used = 0; }
  if (busy || Date.now() < next || used >= 10) return reply(429);
  busy = true;
  try {
    const result = await generate(req, () => {
      used++;
      next = Date.now() + 30000;
    });
    reply(200, result);
  } catch (err) {
    reply(err.message === "size" ? 413 :
      err.message === "invalid" || err instanceof SyntaxError ? 400 : 502);
  } finally { busy = false; }
});
server.requestTimeout = 30000;
server.listen(Number(process.env.PORT || 8080), "0.0.0.0");
