import { offline } from "./offline.mjs";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const localBuild = process.argv.includes("--offline");
  if (localBuild) await offline(p);
  await p.goto(
    (localBuild
      ? "https://kart.invalid/"
      : process.env.GAME_URL || "http://127.0.0.1:5183/") + "?telemetry",
  );
  await p.waitForSelector("#list .on");
  const snap = async (name) => {
    await p.waitForTimeout(600);
    await p.screenshot({ path: "/tmp/phone-" + name + ".jpg" });
  };
  const rush = process.argv.includes("--rush");
  if (rush) await p.tap("#rush");
  await snap("garage");
  await p.tap("#choose");
  await snap("tracks");
  await p.tap("#routes button:nth-child(2)");
  await p.tap("#list button:nth-child(3)");
  await p.tap("#solo");
  await p.waitForSelector("#hud");
  await p.waitForSelector("#launch");
  await snap("launch");
  if (rush) {
    assert.match(await p.innerText("#launch"), /狂飙/);
    for (const key of ["ArrowDown", "coast"])
      assert(!(await p.isVisible("[data-key=" + key + "]")));
  }
  await p.waitForFunction(
    () => Number(document.querySelector("#km").textContent) > 65,
  );
  await snap("go");
  const client = await p.context().newCDPSession(p);
  const touch = async (type, ...buttons) => {
    const touchPoints = await Promise.all(
      buttons.map(async (key, id) => {
        const { x, y, width, height } = await p
          .locator('[data-key="' + key + '"]')
          .boundingBox();
        return { id, x: x + width / 2, y: y + height / 2 };
      }),
    );
    await client.send("Input.dispatchTouchEvent", { type, touchPoints });
  };
  await touch("touchStart", "ArrowRight", "ShiftLeft");
  await snap("drift");
  assert.equal(await p.locator("#pad .pressed").count(), 2);
  await touch("touchMove", "ArrowLeft", "ShiftLeft");
  assert.ok(await p.locator("[data-key=ArrowLeft].pressed").count());
  await touch("touchCancel");
  assert.equal(await p.locator("#pad .pressed").count(), 0);
  await p.tap("#pause");
  await p.setViewportSize({ width: 844, height: 390 });
  await p.tap("#pausePanel .hot");
  await snap("wide");
  if (process.argv.includes("--finish")) {
    await p.evaluate(() =>
      window.addEventListener("lap-sample", (e) => {
        window.sample = e.detail;
      }),
    );
    let peak = 0;
    let previous = "",
      walls = 0,
      contact = false;
    const end = Date.now() + 300000;
    while (!(await p.isVisible("#result"))) {
      assert.ok(Date.now() < end);
      const s = await p.evaluate(() => window.sample);
      if (s) {
        peak = Math.max(peak, s.v);
        if (s.contact && !contact) walls++;
        contact = !!s.contact;
        const error = s.lane + s.yaw * 6;
        const key = error > 1 ? "ArrowLeft" : error < -1 ? "ArrowRight" : "";
        if (key !== previous) {
          if (previous) await touch("touchEnd");
          if (key) await touch("touchStart", key);
          previous = key;
        }
      }
      await p.waitForTimeout(80);
    }
    console.log(
      "peak km/h",
      peak * 3.6,
      "walls",
      walls,
      await p.innerText("#result"),
    );
    await p.setViewportSize({ width: 390, height: 844 });
    await snap("result");
    assert.equal(await p.evaluate(() => innerWidth), 390);
    assert.equal(await p.locator("#splits .scoreRow").count(), 3);
    if (rush) assert.match(await p.innerText("#eventName"), /狂飙/);
    await p.tap("#rematch");
    await p.waitForSelector("#hud");
    await p.waitForSelector("#launch");
    if (rush) assert.match(await p.innerText("#launch"), /狂飙/);
    assert.match(await p.innerText("#stats"), /1 \/ 3 圈/);
  }
  await p.tap("#exit");
  await p.waitForSelector("#list .on");
  await snap("wideGarage");
  if (process.argv.includes("--online")) {
    const guest = await browser.newPage({
      viewport: { width: 360, height: 740 },
      isMobile: true,
      hasTouch: true,
    });
    guest.on("pageerror", (e) => errors.push(e.message));
    await guest.goto(p.url());
    if (rush) await p.tap("#rush");
    await p.tap("#host");
    await p.waitForSelector("#room");
    const code = (await p.innerText("#room")).slice(-4);
    await guest.tap("#list button:nth-child(2)");
    await guest.fill("#code", code);
    await guest.tap("#enter");
    await p.waitForFunction(() =>
      document.querySelector("#names").textContent.includes("豆包"),
    );
    await p.tap("#start");
    for (const page of [p, guest]) {
      await page.waitForFunction(
        () => Number(document.querySelector("#km").textContent) > 40,
      );
      assert.match(
        await page.innerText("#stats"),
        rush ? /狂飙 [12]\/2/ : /2 名/,
      );
      if (rush) {
        assert(!(await page.isVisible("[data-key=ArrowDown]")));
        assert(!(await page.isVisible("[data-key=coast]")));
        await page.waitForFunction(
          () => Number(document.querySelector("#km").textContent) > 150,
        );
      }
      console.log(await page.innerText("#stats"), await page.innerText("#km"));
      await page.tap('[data-key="KeyR"]');
    }
    await guest.close();
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
