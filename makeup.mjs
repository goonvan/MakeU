import {generate, key, provider} from "./models.mjs";
import {account,current,trial,reserve,refund} from "./account.mjs";

let busy=false;
export async function makeup(req,res,origin="https://makeu.top") {
  res.setHeader("Cache-Control","private, no-store");
  res.setHeader("X-Content-Type-Options","nosniff");
  const reply=(status,data={})=>res.writeHead(status,{"Content-Type":"application/json"}).end(JSON.stringify(data));
  if(req.url==="/health" && req.method==="GET") return reply(200,{ok:true});
  if(!["/api/makeup","/api/account"].includes(req.url) ||
     (req.headers.origin && req.headers.origin!==origin) ||
     (req.headers["sec-fetch-site"] && req.headers["sec-fetch-site"]!=="same-origin") ||
     (req.method!=="GET" && (req.method!=="POST" || req.headers.origin!==origin ||
        req.headers["content-type"]!=="application/json"))) return reply(403);
  try {
    if(req.url==="/api/account") return await account(req,res,reply);
    const user=await current(req);
    if(!user) return reply(401,{reason:"login"});
    if(!key || provider!=="MiniMax") return reply(503,{reason:"auth"});
    const quota=await trial(req,user);
    const reason=quota.reason || (busy?"busy":"");
    if(req.method==="GET") return reply(200,{...quota.info,reason});
    if(reason) return reply(429,{...quota.info,reason});
    if(Number(req.headers["content-length"])>6000000) return reply(413);
    busy=true;
    let reserved=false;
    try {
      const result=await generate(req,async()=>{
        await reserve(quota);
        reserved=true;
      });
      return reply(200,{...result,...quota.info});
    } catch(err) {
      if(err.limit) return reply(429,{...quota.info,reason:err.limit});
      if(reserved){
        await refund(quota);
        const detail=err.upstream || {reason:err.name==="TimeoutError"?"timeout":
          err.message==="alignment"?"alignment":err.message==="no analysis"?"empty":"connection"};
        return reply(502,{...quota.info,...detail});
      }
      return reply(err.message==="size"?413:err.message==="invalid"||err instanceof SyntaxError?400:503,quota.info);
    } finally {busy=false}
  } catch(err) {
    return reply(err instanceof SyntaxError?400:503,{reason:"offline"});
  }
}
