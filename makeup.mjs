import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";
import { isIP } from "node:net";
import { generate, key, provider } from "./models.mjs";

if (!key || provider !== "MiniMax") throw Error("Configure MINIMAX_API_KEY");
const origin = "https://makeu.top";
const signingKey = createHmac("sha256", key).update("makeu/trial/v1").digest();
const sign = data => createHmac("sha256", signingKey).update(data).digest("base64url");
const daily = 3;
const dayMs = 86400000;
const counters = new Map();
let busy = false, next = 0, currentDay = -1, attempts = 0;

function network(req, day) {
  // The edge appends its observed peer. Never trust the first forwarded address.
  const last = req.headers["x-forwarded-for"]?.split(",").at(-1).trim();
  const ip = isIP(last || "") ? last : req.socket.remoteAddress;
  return sign("net:" + day + ":" + ip);
}

function trial(req, res) {
  const now = Date.now(), day = Math.floor((now + 8*3600000) / dayMs);
  const resetAt = (day + 1)*dayMs - 8*3600000;
  if (day !== currentDay) {
    currentDay = day;
    attempts = 0;
    counters.clear();
  }
  const token = req.headers.cookie?.match(/(?:^|; *)__Host-mu=([^;]+)/)?.[1] || "";
  const [date, visitor, count, stamp, mac] = token.split(".");
  const valid = date === String(day) && /^[a-f0-9-]{36}$/.test(visitor) &&
    /^[0-3]$/.test(count) && /^\d{1,13}$/.test(stamp) &&
    /^[\w-]{43}$/.test(mac || "") &&
    timingSafeEqual(Buffer.from(mac), Buffer.from(sign([date,visitor,count,stamp].join("."))));
  const id = valid ? visitor : randomUUID();
  const net = network(req,day);
  const used = Math.max(valid ? Number(count) : 0, counters.get(id) || 0);
  const shared = counters.get(net) || 0;
  const save = (n, at) => {
    const value = [day,id,n,at].join(".");
    res.setHeader("Set-Cookie","__Host-mu=" + value + "." + sign(value) +
      "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=" + Math.ceil((resetAt-now)/1000));
  };
  const info = {remaining: daily-used, resetAt};
  const reason = used >= daily ? "daily" : shared >= 6 ? "network" :
    attempts >= 10 ? "capacity" : busy || now < next ||
    (valid && now < +stamp + 30000) ? "busy" : "";
  return {
    valid, reason, info,
    refresh() { save(used,valid ? stamp : 0); },
    reserve() {
      attempts++;
      next = Date.now()+30000;
      counters.set(net,shared+1);
      counters.set(id,used+1);
      info.remaining--;
      save(used+1,Date.now());
    },
    refund() {
      if (day !== currentDay) return;
      counters.set(id,used);
      info.remaining++;
      save(used,Date.now());
    },
  };
}

export async function makeup(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const reply = (status, data = {}) => res.writeHead(status, {
    "Content-Type": "application/json",
  }).end(JSON.stringify(data));
  if (req.url === "/health" && req.method === "GET") return reply(200, {ok:true});
  if (req.url !== "/api/makeup" || (req.headers.origin && req.headers.origin !== origin) ||
      (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"] !== "same-origin"))
    return reply(403);
  const quota = trial(req,res);
  if (req.method === "GET") {
    quota.refresh();
    return reply(200,{...quota.info,reason:quota.reason});
  }
  if (req.method !== "POST" || req.headers.origin !== origin) return reply(403);
  if (req.headers["content-type"] !== "application/json") return reply(400);
  if (!quota.valid) return reply(403,{reason:"cookie"});
  if (Number(req.headers["content-length"]) > 6000000) return reply(413);
  if (quota.reason) return reply(429,{...quota.info,reason:quota.reason});
  busy = true;
  let reserved = false;
  try {
    const result = await generate(req, () => {
      quota.reserve();
      reserved = true;
    });
    reply(200, {...result,...quota.info});
  } catch (err) {
    if (reserved) {
      quota.refund();
      const detail = err.upstream || {reason: err.name === "TimeoutError" ? "timeout" :
        err.message === "no analysis" ? "empty" : "connection"};
      return reply(502, {...quota.info, ...detail});
    }
    reply(err.message === "size" ? 413 :
      !reserved && (err.message === "invalid" || err instanceof SyntaxError) ? 400 : 502,quota.info);
  } finally { busy = false; }
}
