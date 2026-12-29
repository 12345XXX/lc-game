import { chromium } from "playwright";
import assert from "node:assert/strict";
import { offline } from "./offline.mjs";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await offline(page);
  await page.goto("https://kart.invalid/?telemetry");
  const shot = (name) =>
    page.screenshot({ path: "/tmp/roadster-" + name + ".jpg" });
  await page.getByRole("button", { name: /Roadster/ }).tap();
  await page.waitForTimeout(350);
  await shot("garage");
  await page.tap("#choose");
  await page.tap("#routes button:nth-child(2)");
  await page.evaluate(() =>
    addEventListener("lap-sample", (e) => (window.sample = e.detail)),
  );
  await page.tap("#solo");
  await page.waitForFunction(() => window.sample?.v > 22);
  await shot("start");
  await page.tap("#ability");
  await page.waitForFunction(
    () => window.sample.active > 45 && window.sample.active < 86,
  );
  assert.match(await page.innerText("#message"), /飞越中/);
  assert.equal(await page.evaluate(() => window.sample.v), 68);
  await shot("air");
  await page.waitForFunction(() => window.sample.active === 0);
  await shot("land");
  const s = await page.evaluate(() => window.sample);
  assert(s.cooldown > 0 && s.d > 70 && s.car === 6);
  console.log(s.car, s.v, s.d, s.cooldown);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
