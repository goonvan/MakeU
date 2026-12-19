import assert from "node:assert/strict";
const send = globalThis.fetch;
process.env.MINIMAX_API_KEY = "local-test";
process.env.PORT = "3307";
process.env.MINIMAX_REGION = "cn";
let calls = 0;
globalThis.fetch = async (url, { body }) => {
  calls++;
  if (url === "https://api.minimax.cn/v1/chat/completions") {
    assert.equal(
      JSON.parse(body).messages[0].content[1].image_url.url,
      "data:image/jpeg;base64,AAAA",
    );
    return Response.json({
      choices: [{ message: { content: "<think>test</think>advice" } }],
    });
  }
  assert.equal(url, "https://api.minimax.cn/v1/images/edits");
  assert.equal(body.get("image[]").size, 3);
  assert.equal(body.get("response_format"), "b64_json");
  if (calls === 4) throw Error("test failure");
  return Response.json({ data: [{ b64_json: "AAA" }] });
};
const { server } = await import("./server.mjs");
await new Promise((r) => setTimeout(r, 100));
const origin = "http://127.0.0.1:3307";
const call = (provider) =>
  send(origin + "/api/makeup", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify({
      provider,
      photo: "data:image/jpeg;base64,AAAA",
      index: 1,
    }),
  });
assert.equal((await call("OpenAI")).status, 502);
assert.equal(calls, 0);
assert.deepEqual(await (await call("MiniMax")).json(), {
  advice: "advice",
  image: "data:image/png;base64,AAA",
});
assert.deepEqual(await (await call("MiniMax")).json(), {
  advice: "advice",
  image: null,
});
assert.equal(calls, 4);
console.log("MiniMax offline integration passed");
server.close();
server.closeAllConnections();
