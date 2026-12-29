import { chromium } from "playwright";
import { offline } from "./offline.mjs";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    isMobile: true,
    hasTouch: true,
    viewport: { width: 390, height: 844 },
  });
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.error(e.message);
  });
  await offline(p);
  await p.goto("https://kart.invalid/?telemetry");
  await p.waitForSelector("#list .on");
  const snap = async (n) => p.screenshot({ path: "/tmp/kart-" + n + ".jpg" });
  await snap("select");
  await p.tap("#choose");
  await p.tap("#routes button:nth-child(2)");
  await p.tap("#list button:nth-child(3)");
  await p.evaluate(() =>
    addEventListener("lap-sample", (e) => (window.sample = e.detail)),
  );
  await p.tap("#solo");
  await p.waitForFunction(() => window.sample?.v > 19);
  await p.tap("#ability");
  await p.waitForFunction(() => window.sample.cooldown > 0);
  await snap("skill");
  const c = await p.context().newCDPSession(p);
  const b = await p.locator("[data-key=ArrowRight]").boundingBox();
  await c.send("Input.dispatchTouchEvent", {
    type: "touchStart",
    touchPoints: [{ x: b.x + 28, y: b.y + 28 }],
  });
  await p.waitForFunction(() => window.sample.impact > 0);
  await snap("wall");
  await c.send("Input.dispatchTouchEvent", {
    type: "touchEnd",
    touchPoints: [],
  });
  for (const [width, height] of [
    [320, 568],
    [360, 740],
    [390, 844],
    [844, 390],
    [667, 375],
    [568, 320],
  ]) {
    await p.setViewportSize({ width, height });
    await p.waitForTimeout(260);
    await snap(width);
    const keys = await p.locator("#pad button").evaluateAll((bs) =>
      bs.map((b) => ({
        ...b.getBoundingClientRect().toJSON(),
        key: b.dataset.key,
      })),
    );
    const left = keys.find((k) => k.key === "ArrowLeft");
    const right = keys.find((k) => k.key === "ArrowRight");
    const drift = keys.find((k) => k.key === "ShiftLeft");
    assert.ok(Math.abs(left.right - right.left) < 0.1);
    for (const key of [left, right])
      assert.ok(key.width * key.height > 1.6 * drift.width * drift.height);
    const seam = right.left;
    const y = right.top + right.height / 2;
    const steer = async (type, offset, expected) => {
      await c.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: [{ x: seam + offset, y }],
      });
      await p.waitForSelector("#pad .pressed[data-key=" + expected + "]", {
        timeout: 1000,
      });
    };
    await steer("touchStart", -1, "ArrowLeft");
    await steer("touchMove", 2, "ArrowLeft");
    await steer("touchMove", 9, "ArrowRight");
    await steer("touchMove", -2, "ArrowRight");
    await steer("touchMove", -9, "ArrowLeft");
    await c.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    console.log(
      width,
      left.width,
      left.height,
      Math.round(height - Math.max(...keys.map((k) => k.bottom))),
    );
    for (const a of keys) {
      assert.ok(
        a.left >= 0 &&
          a.right <= width &&
          a.bottom <= height - (height > width ? height * 0.14 : height * 0.09),
        a.key,
      );
      for (const b of keys)
        if (a !== b)
          assert.ok(
            a.left >= b.right ||
              a.right <= b.left ||
              a.bottom <= b.top ||
              a.top >= b.bottom,
            a.key + " overlaps " + b.key,
          );
    }
  }
  await p.setViewportSize({ width: 390, height: 844 });
  await p.tap("#pause");
  await p.tap("#pausePanel .raisePad");
  await p.tap("#pausePanel .hot");
  await p.waitForTimeout(300);
  await p.evaluate(() => {
    const toolbar = document.createElement("div");
    toolbar.style.cssText =
      "position:fixed;inset:auto 0 0;height:150px;z-index:10;background:#2228";
    document.body.append(toolbar);
    for (const button of document.querySelectorAll("#pad button")) {
      const r = button.getBoundingClientRect();
      if (
        r.bottom > innerHeight - 150 ||
        document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !==
          button
      )
        throw Error("blocked " + button.dataset.key);
    }
  });
  await snap("raised");
  await p.reload();
  assert.match(await p.innerText("#garage .raisePad"), /高位/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
