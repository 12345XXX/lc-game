import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1100, height: 680 },
  });
  const errors = [];
  const cdp = await page.context().newCDPSession(page);
  async function heap() {
    await cdp.send("HeapProfiler.collectGarbage");
    return Math.round((await cdp.send("Runtime.getHeapUsage")).usedSize / 1024);
  }
  page.on("pageerror", (e) => {
    console.error(e);
    errors.push(e);
  });
  page.on("console", (m) => {
    if (m.type() === "error") {
      console.error(m.text());
      errors.push(m.text());
    }
  });
  page.setDefaultTimeout(10000);
  const shot = (name) =>
    page.screenshot({ path: "/tmp/pulse-" + name + ".jpg", quality: 88 });
  await page.goto("http://127.0.0.1:5193/?telemetry");
  await page.waitForSelector("#list .on");
  await shot("home");
  console.log("garage KiB", await heap());
  await page.click("#pulseMode");
  await page.waitForSelector("#pulseArena .start");
  await shot("intro");
  await page.evaluate(() => {
    window.samples = [];
    window.addEventListener("pulse-sample", (e) =>
      samples.push({ ...e.detail, stamp: performance.now() }),
    );
  });
  for (let i = 0; i < 2; i++) {
    await page.evaluate(() => (samples.length = 0));
    await page
      .locator("#pulseArena .levels button")
      .nth(i + 1)
      .click();
    await page.click("#pulseArena .start");
    await page.waitForFunction(() => samples.length > 2);
    assert.equal(
      await page.evaluate(() => document.pointerLockElement?.id),
      "pulseArena",
    );
    await shot("view" + i);
    await page.keyboard.press("f");
    await page.mouse.down();
    await page.waitForTimeout(750);
    await page.mouse.up();
    await page.keyboard.press("r");
    await page.keyboard.down("w");
    await page.waitForTimeout(650);
    await page.keyboard.up("w");
    await shot("move" + i);
    await page.keyboard.press(i ? "Escape" : "p");
    await page.waitForSelector("#pulseArena .start");
    await page.waitForFunction(() => !document.pointerLockElement);
    await page.click("#pulseArena .start");
    await page.waitForFunction(() => !!document.pointerLockElement);
    await page.keyboard.down("Space");
    for (let k = 0; k < 75; k++) {
      const s = await page.evaluate(() => samples.at(-1));
      if (!s.time) break;
      if (s.player.z > 16.35) {
        await page.keyboard.press("f");
        continue;
      }
      const b = s.bots
        .filter((b) => b[2] && !b[3])
        .sort(
          (a, b) =>
            Math.hypot(a[0] - s.player.x, a[1] - s.player.z) -
            Math.hypot(b[0] - s.player.x, b[1] - s.player.z),
        )[0];
      if (b) {
        const angle = Math.atan2(s.player.x - b[0], s.player.z - b[1]) - s.yaw;
        const offset = Math.atan2(Math.sin(angle), Math.cos(angle));
        await page.evaluate(
          (x) =>
            window.dispatchEvent(
              new MouseEvent("mousemove", { movementX: x, buttons: 1 }),
            ),
          Math.round(-offset / 0.0023),
        );
      }
      if (k === 6) await shot("action" + i);
      await page.waitForTimeout(630);
    }
    await page.keyboard.up("Space");
    await page.waitForSelector("#pulseArena .start", { timeout: 90000 });
    await shot("finish" + i);
    console.log(
      await page.evaluate(() => {
        const s = samples.at(-1);
        return {
          fps: (1000 * samples.length) / (s.stamp - samples[0].stamp),
          last: s,
          invalid: samples.filter((a) => a.bots.some((b) => !b[4])).length,
          blocked: samples.filter(
            (a, i) =>
              i >= 120 &&
              a.bots.some(
                (b, j) =>
                  !b[2] &&
                  !b[3] &&
                  !samples[i - 120].bots[j][3] &&
                  Math.hypot(
                    b[0] - samples[i - 120].bots[j][0],
                    b[1] - samples[i - 120].bots[j][1],
                  ) < 0.01,
              ),
          ).length,
        };
      }),
    );
    assert(
      await page.evaluate(
        () =>
          samples.at(-1).score > 0 &&
          !samples.at(-1).time &&
          samples.every((a) => a.valid && a.bots.every((b) => b[4])),
      ),
    );
    await page.evaluate(() => (samples.length = 0));
    console.log("end KiB", await heap());
  }
  await page.click("#pulseArena .back");
  await page.waitForSelector("#garage");
  assert(await page.evaluate(() => !document.pointerLockElement));
  for (let j = 0; j < 3; j++) {
    await page.click("#pulseMode");
    await page.click("#pulseArena .back");
    await page.waitForSelector("#garage");
    console.log("return KiB", await heap());
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
