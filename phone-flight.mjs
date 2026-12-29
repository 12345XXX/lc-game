import { dragonGate } from "./dragon-access.ts";
const testPin = "0009",
  gate = dragonGate(testPin);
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
  await page.routeWebSocket("wss://kart.invalid/race", (ws) =>
    ws.onMessage((raw) => {
      const m = JSON.parse(raw);
      const error = gate(m.car, m.pin, "test");
      ws.send(JSON.stringify(error ? { error } : { solo: m.solo }));
    }),
  );
  await page.goto("https://kart.invalid/?telemetry");
  const dragon = process.argv.includes("--dragon");
  const shot = (name) =>
    page.screenshot({
      path: (dragon ? "/tmp/dragon-" : "/tmp/roadster-") + name + ".jpg",
    });
  await page.getByRole("button", { name: dragon ? /金龙/ : /Roadster/ }).tap();
  await page.waitForTimeout(350);
  await page.evaluate(() => (document.querySelector("#garage").scrollTop = 0));
  await shot("garage");
  await page.tap("#choose");
  await page.tap("#routes button:nth-child(2)");
  await page.evaluate(() =>
    addEventListener("lap-sample", (e) => (window.sample = e.detail)),
  );
  await page.tap("#solo");
  if (dragon) {
    await shot("lock");
    await page.fill("#dragonPin", "0000");
    await page.tap("#lockGo");
    await page.waitForFunction(() =>
      document.querySelector("#pinError").textContent.includes("错误"),
    );
    assert(!(await page.isVisible("#hud")));
    await page.fill("#dragonPin", testPin);
    await page.tap("#lockGo");
  }
  await page.waitForFunction(() => window.sample?.v > 22);
  await shot("start");
  await page.tap("#ability");
  if (dragon) {
    await page.waitForFunction(
      () => window.sample.active > 0 && window.sample.active < 250,
    );
    assert.equal(await page.evaluate(() => window.sample.tanks), 1);
    await shot("soar");
    await page.tap("[data-key=KeyJ]");
    await page.waitForFunction(() => window.sample.v === 97.5);
    assert.match(await page.innerText("#message"), /龙腾/);
  } else {
    await page.waitForFunction(
      () => window.sample.active > 45 && window.sample.active < 86,
    );
    assert.match(await page.innerText("#message"), /飞越中/);
    assert.equal(await page.evaluate(() => window.sample.v), 68);
  }
  await shot("air");
  await page.waitForFunction(() => window.sample.active === 0);
  await shot("land");
  const s = await page.evaluate(() => window.sample);
  assert(s.cooldown > 0 && s.d > 70 && s.car === (dragon ? 7 : 6));
  console.log(s.car, s.v, s.d, s.cooldown);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
