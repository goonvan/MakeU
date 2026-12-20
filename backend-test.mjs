import assert from "node:assert/strict";
import { once } from "node:events";
const send = fetch;
Object.assign(process.env, {
  MINIMAX_API_KEY:"dummy", MINIMAX_REGION:"cn",
  MAKEU_ACCESS_CODE:"integration-test-only", PORT:"0",
});
let calls = 0;
globalThis.fetch = async (url, init) => {
  calls++;
  assert.equal(init.headers.Authorization,"Bearer dummy");
  if (url.endsWith("/chat/completions"))
    return Response.json({choices:[{message:{content:"test"}}]});
  assert.equal(url,"https://api.minimax.cn/v1/images/edits");
  return Response.json({data:[{b64_json:"AAA"}]});
};
const {server} = await import("./backend.mjs");
await once(server,"listening");
try {
  const api = "http://127.0.0.1:"+server.address().port+"/api/makeup";
  const headers = {origin:"https://makeu.top","content-type":"application/json",
    "x-makeu-code":process.env.MAKEU_ACCESS_CODE};
  const post = (extra={},photo="/9j/AA==") => send(api,{method:"POST",
    headers:{...headers,...extra}, body:JSON.stringify({provider:"MiniMax",index:0,
      en:false, diagnosis:true, photo:"data:image/jpeg;base64,"+photo})});
  assert.equal((await send(api,{method:"OPTIONS",headers})).status,204);
  assert.equal((await post({origin:"https://example.org"})).status,403);
  assert.equal((await post({"x-makeu-code":"wrong"})).status,401);
  assert.equal((await post({},"AAAA")).status,400);
  assert.equal(calls,0);
  const response = await post();
  assert.equal(response.headers.get("access-control-allow-origin"),headers.origin);
  assert.deepEqual(await response.json(),{advice:"test",image:"data:image/png;base64,AAA"});
  assert.equal((await post()).status,429);
  assert.equal(calls,2);
  console.log("Backend checks passed");
} finally {server.close();}
