import { createHash, randomBytes, timingSafeEqual, scrypt, createHmac } from "node:crypto";
import { promisify } from "node:util";
import { isIP } from "node:net";

const hash = value => createHash("sha256").update(value).digest("hex");
const derive = promisify(scrypt);
const lifetime = 7 * 86400;
const sessionKey = req => {
  const token = req.headers.cookie?.match(/(?:^|; *)__Host-mu-session=([a-f0-9]{64})(?:;|$)/)?.[1];
  return token && "mu:session:" + hash(token);
};

export async function redis(...command) {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (!/^https:\/\/[a-z0-9-]+\.upstash\.io\/?$/i.test(url || "") || !token) throw Error("storage");
  const r = await fetch(url, {
    method:"POST", redirect:"error", signal:AbortSignal.timeout(6000),
    headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},
    body:JSON.stringify(command)
  });
  if (!r.ok) throw Error("storage");
  const data = await r.json();
  if (data.error || !Object.hasOwn(data,"result")) throw Error("storage");
  return data.result;
}
export function network(req, bucket) {
  const last = req.headers["x-forwarded-for"]?.split(",").at(-1).trim();
  const address = isIP(last || "") ? last : req.socket.remoteAddress;
  return createHmac("sha256",process.env.UPSTASH_REDIS_REST_TOKEN).update(bucket+":"+address).digest("hex");
}
export async function current(req) {
  const id = sessionKey(req);
  return id ? redis("GET",id) : null;
}
async function limited(key, limit, seconds) {
  const n = await redis("INCR",key);
  if(n === 1) await redis("EXPIRE",key,seconds);
  return n > limit;
}
let hashing = false;
export async function account(req,res,reply) {
  if(req.method === "GET") return reply(200,{user:await current(req)});
  const old = sessionKey(req);
  const cookie = value => res.setHeader("Set-Cookie","__Host-mu-session="+value+
    "; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age="+(value ? lifetime : 0));
  let raw="";
  req.setEncoding("utf8");
  for await (const part of req) {
    raw+=part;
    if(raw.length>2048) return reply(413);
  }
  const {action, username, password} = JSON.parse(raw) || {};
  if(action==="logout"){
    if(old) await redis("DEL",old);
    cookie("");
    return reply(200,{user:null});
  }
  if(!["register","login"].includes(action) || typeof username!=="string" ||
    !/^[\p{Script=Han}a-zA-Z0-9_]{3,24}$/u.test(username) || typeof password!=="string" ||
    password.length<10 || password.length>128 || !password.trim()) return reply(400,{reason:"format"});
  const id = "mu:user:"+hash(username.toLowerCase());
  const bucket = Math.floor(Date.now()/900000);
  const net = network(req,bucket);
  if(hashing || await limited("mu:login:"+net,25,1800) ||
    await limited(id+":attempt:"+bucket,12,1800) ||
    (action==="register" && await limited("mu:signup:"+net,5,1800))) return reply(429,{reason:"rate"});
  const record = JSON.parse(await redis("GET",id) || "null");
  const salt = record?.salt || randomBytes(16).toString("hex");
  if(hashing) return reply(429,{reason:"rate"});
  hashing=true;
  let digest;
  try {
    digest=await derive(password,salt,64,{N:32768,r:8,p:3,maxmem:64*1024*1024});
  } finally { hashing=false; }
  if(action==="register"){
    if(record || !await redis("SET",id,JSON.stringify({username,salt,digest:digest.toString("hex")}),"NX"))
      return reply(409,{reason:"taken"});
  } else if(!record || !timingSafeEqual(digest,Buffer.from(record.digest,"hex"))){
    return reply(401,{reason:"invalid"});
  }
  const token = randomBytes(32).toString("hex");
  const user = record?.username || username;
  await redis("SET","mu:session:"+hash(token),user,"EX",lifetime);
  if(old) await redis("DEL",old);
  cookie(token);
  return reply(200,{user});
}

export async function trial(req,user) {
  const day = Math.floor((Date.now()+28800000)/86400000);

  const prefix = "mu:day:"+day+":";
  const personal = "mu:lifetime:user:"+hash(user.toLowerCase());
  await redis("EVAL",`
    if redis.call('exists',KEYS[1]) == 0 then
      local used = 0
      for i=2,#KEYS do used = used + tonumber(redis.call('get',KEYS[i]) or '0') end
      redis.call('set',KEYS[1],used)
    end
    return 1`,4,personal,...[day,day-1,day-2].map(d=>"mu:day:"+d+":user:"+hash(user)));
  const keys = [personal,prefix+"net:"+network(req,day),prefix+"total","mu:cooldown"];
  const access = "mu:unlimited:"+hash(user.toLowerCase());
  const [used,shared,total,cooling,grant] = await redis("MGET",...keys,access);
  if(grant==="1") return {
    reason:cooling?"busy":"", info:{unlimited:true,remaining:null}, keys,access
  };
  const info = {remaining:Math.max(0,3-Number(used))};
  const reason = used>=3?"daily":shared>=6?"network":total>=10?"capacity":cooling?"busy":"";
  return {reason,info,keys};
}

// Check and reserve together across concurrent function instances.
const reserveScript = `
for i=1,3 do
  if tonumber(redis.call('get',KEYS[i]) or '0') >= tonumber(ARGV[i]) then return i end
end
if redis.call('exists',KEYS[4]) == 1 then return 4 end
redis.call('set',KEYS[4],'1','EX',30)
for i=1,3 do
  redis.call('incr',KEYS[i])
  if i > 1 then redis.call('expire',KEYS[i],172800) end
end
return 0`;
export async function reserve(quota) {
  if(quota.info.unlimited) {
    // Verify the private grant again at reservation time. Keep the shared cooldown.
    const allowed = await redis("EVAL",`
      if redis.call('get',KEYS[1]) ~= '1' then return 0 end
      if redis.call('set',KEYS[2],'1','NX','EX',30) then return 1 end
      return 0`,2,quota.access,quota.keys[3]);
    if(allowed!==1) throw Object.assign(Error("limit"),{limit:"busy"});
    return;
  }
  const reason = await redis("EVAL",reserveScript,4,...quota.keys,3,6,10);
  if(reason) throw Object.assign(Error("limit"),{limit:["","daily","network","capacity","busy"][reason]});
  quota.info.remaining--;
}
export async function refund(quota) {
  if(quota.info.unlimited) return;
  await redis("DECR",quota.keys[0]);
  quota.info.remaining++;
}
