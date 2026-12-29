import { chromium } from "playwright";
import assert from "node:assert/strict";
import { fleet } from "./garage.ts";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1152, height: 648 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?telemetry`);
  for (const [i, spec] of fleet.entries()) {
    await page.locator("#list button").nth(i).click();
    await page.evaluate(
      () =>
        new Promise((r) =>
          requestAnimationFrame(() => requestAnimationFrame(() => r())),
        ),
    );
    assert((await page.innerText("#caption")).includes(spec.name));
    assert(
      (await page.innerText("#ratings")).includes(
        Math.round(spec.speed * 3.6) + " km/h",
      ),
    );
    await page.screenshot({ path: "/tmp/d4ad-car-" + i + ".jpg" });
  }
  await page.evaluate(() =>
    window.addEventListener("lap-sample", (e) => (window.sample = e.detail)),
  );
  const testCar = fleet.findIndex((v) => v.kind === "flight");
  await page.locator("#list button").nth(testCar).click();
  await page.click("#solo");
  await page.keyboard.down("ArrowUp");
  await page.waitForFunction(() => window.sample?.v > 20);
  const sample = await page.evaluate(() => window.sample);
  assert.equal(sample.car, testCar);
  assert(
    Math.abs(sample.v - (sample.tick / 60) * fleet[testCar].acceleration) <
      0.001,
  );
  assert.deepEqual(errors, []);
  console.log("八车选车、仪表、Roadster 发车加速度通过", sample.tick, sample.v);
} finally {
  await browser.close();
}
