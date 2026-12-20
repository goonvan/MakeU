import assert from "node:assert/strict";
import { once } from "node:events";
import { createServer } from "node:http";
const send = fetch;
Object.assign(process.env, {MINIMAX_API_KEY:"dummy",MINIMAX_REGION:"cn"});
let calls = 0, fail=false;
let time = Date.parse("2026-12-20T15:50:00Z");
Date.now=()=>time;
globalThis.fetch = async (url,init)=>{
  calls++;
  assert.equal(init.headers.Authorization,"Bearer dummy");
  if (fail) throw Error("mock error");
  if (url.endsWith("/chat/completions"))
    return Response.json({choices:[{message:{content:"test"}}]});
  assert.equal(url,"https://api.minimax.cn/v1/images/edits");
  return Response.json({data:[{b64_json:"AAA"}]});
};
const servers=[];
async function boot(n){
  const {makeup}=await import("./makeup.mjs?instance="+n);
  const server=createServer(makeup).listen(0,"127.0.0.1");
  servers.push(server);
  await once(server,"listening");
  return "http://127.0.0.1:"+server.address().port+"/api/makeup";
}
try{
  let url=await boot(1), cookie="", ip="192.0.2.1";
  const req=async(method="GET",extra={},photo="/9j/AA==")=>{
    const headers={origin:"https://makeu.top","content-type":"application/json",
      cookie,"x-forwarded-for":ip,...extra};
    const body=method==="GET"?undefined:JSON.stringify({provider:"MiniMax",index:0,
      en:false,diagnosis:calls%4===0,photo:"data:image/jpeg;base64,"+photo});
    const r=await send(url,{method,headers,body});
    const c=r.headers.get("set-cookie");
    if(c){assert.match(c,/Secure; HttpOnly; SameSite=Strict/);cookie=c.split(";")[0]}
    return {status:r.status,...await r.json()};
  };
  assert.equal((await req("POST")).status,403);
  assert.equal((await req()).remaining,3);
  const original=cookie;
  assert.equal((await req("POST",{origin:"https://example.com"})).status,403);
  assert.equal((await req("POST",{cookie:cookie+"x"})).status,403);
  assert.equal((await req("POST",{},"AAAA")).status,400);
  assert.equal(calls,0);
  const result=await req("POST");
  assert.equal(result.advice,"test");
  assert.equal(result.remaining,2);
  assert.equal((await req("POST")).reason,"busy");
  for(const left of [1,0]){
    time+=31000;
    assert.equal((await req("POST")).remaining,left);
  }
  assert.equal((await req("POST")).reason,"daily");
  assert.equal((await req("POST",{cookie:original})).reason,"daily");
  assert.equal(calls,6);
  const exhausted=cookie;
  cookie="";
  assert.equal((await req()).remaining,3);
  for(let i=0;i<3;i++){time+=31000;assert.equal((await req("POST")).status,200)}
  cookie="";
  assert.equal((await req()).reason,"network");
  time+=31000;
  assert.equal((await req("POST")).reason,"network");
  for(let i=0;i<4;i++){
    ip="192.0.2."+(i+2);cookie="";await req();time+=31000;
    assert.equal((await req("POST")).status,200)
  }
  assert.equal((await req("POST")).reason,"capacity");
  cookie=exhausted;
  url=await boot(2);
  assert.equal((await req("POST")).reason,"daily");
  time=Date.parse("2026-12-20T16:00:00Z");
  assert.equal((await req()).remaining,3);
  fail=true;
  assert.equal((await req("POST")).status,502);
  assert.equal((await req()).remaining,3);
  console.log("Trial, origin, cooldown, replay, IP, instance cap, restart, midnight and refund passed");
}finally{for(const s of servers)s.close()}
