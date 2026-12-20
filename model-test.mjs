import { chromium, devices } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--no-proxy-server"],
});
try {
  const p = await b.newPage(devices["Pixel 5"]);
  const url =
    process.env.TEST_URL ||
    "http://127.0.0.1:" + (process.env.PORT || 3000) + "/";
  let bytes = 0,
    count = 0,
    block = !process.env.TEST_URL;
  p.on("pageerror", (e) => console.log(e.message));
  p.on("requestfailed", (r) => console.log(r.url(), r.failure()));
  p.on("requestfinished", async (r) => {
    if (r.url().endsWith(".bin")) bytes += (await r.sizes()).responseBodySize;
  });
  p.on("request", (r) => {
    if (!block && r.url().endsWith(".bin")) count++;
  });
  if (block)
    await p.route("**/*.bin", (r) => {
      count++;
      return block && r.request().url().endsWith("-4.bin")
        ? r.abort()
        : r.continue();
    });
  for (let i = 0; i < 2; i++) {
    await p.goto(url, { waitUntil: "domcontentloaded" });
    await p.locator(".actions button").nth(i).click();
    if (await p.locator(".methods").count()) await p.locator(".methods button").last().click();
    const start = Date.now();
    await p.locator("input[type=file]").setInputFiles("public/0.webp");
  await p.locator(".upload-box .start-makeup").click();
    if (block) {
      await p.locator(".upload-box aside button").waitFor();
      block = false;
      await p.locator(".upload-box aside button").click();
      await p.locator(".upload-box aside").waitFor({ state: "hidden" });
    }
    await p
      .locator(".compare,.upload-box aside[role=alert]")
      .first()
      .waitFor({ timeout: 250000 });
    if (!(await p.locator(".compare").count()))
      throw Error(await p.locator(".upload-box").innerText());
    console.log(i, Date.now() - start, count, bytes);
    if (i) assert.equal(count, 0);
    count = 0;
  }
} finally {
  await b.close();
}
