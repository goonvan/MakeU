import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(process.env.SITE_URL ? 120000 : 10000);
  const failures = [];
  page.on("pageerror", (e) => failures.push(e.message));
  page.on("request", (r) => {
    if (r.method() === "POST") failures.push("Unexpected photo transmission");
  });
  await page.goto(process.env.SITE_URL || "http://127.0.0.1:" + (process.env.PORT || 3000));
  const el = (s) => page.locator(s);
  await el(".heart").first().click();
  await el(".tools button").first().click();
  await page.reload();
  await el(".heart[aria-pressed=true]").waitFor();
  assert.equal(await el("html").getAttribute("lang"), "en");
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 840 });
    assert(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  }
  await el("nav button").last().click();
  await el(".chips button").nth(1).click();
  assert.equal(await el(".look").count(), 3);
  await el(".look").first().click();
  if (await el(".methods").count()) await el(".methods button").last().click();
  const file = el("input[type=file]");
  await file.setInputFiles({
    name: "invalid.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from("bad"),
  });
  await el("aside").waitFor();
  await file.setInputFiles("public/0.webp");
  await el(".upload-box .start-makeup").click();
  await el(".compare").waitFor();
  const images = new Set();
  for (const b of await el(".choices button").all()) {
    await b.click();
    images.add(await el(".preview a").getAttribute("href"));
  }
  assert.equal(images.size, 6);
  const download = page.waitForEvent("download");
  await el(".preview a").click();
  assert.equal((await download).suggestedFilename(), "MakeU.jpg");
  await el(".region button").nth(1).click();
  await el(".unzoom").click();
  await el("nav button").nth(2).click();
  await file.setInputFiles("public/1.webp");
  await el(".upload-box .start-makeup").click();
  await el(".compare").waitFor();
  assert.equal(await el(".region p").count(), 6);
  await el("input[type=range]").first().fill("90");
  await el("label input").fill("0");
  assert.equal(
    await el(".compare img").first().getAttribute("src"),
    await el(".compare img").last().getAttribute("src"),
  );
  assert.deepEqual(failures, []);
  console.log("MakeU smoke tests passed");
} finally {
  await browser.close();
}
