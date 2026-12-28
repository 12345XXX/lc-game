import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
const dir = process.argv[2] || "/tmp/pulse-views";
await mkdir(dir, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1240, height: 760 } });
  const errors = [];
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("pageerror", (e) => errors.push(e));
  await p.clock.install({ time: new Date("2026-01-01T00:00:00Z") });
  await p.goto("http://127.0.0.1:5193/");
  await p.click("#pulseMode");
  await p.waitForSelector("#pulseArena .start");
  await p.clock.pauseAt(new Date("2026-01-01T00:00:20Z"));
  const shot = async (name) => {
    await p.clock.runFor(48);
    await p.screenshot({ path: dir + "/" + name + ".jpg", quality: 94 });
  };
  await shot("intro");

  await p.locator("#pulseArena .start").evaluate((b) => b.click());
  await shot("hall");
  await p.keyboard.press("f");
  await p.clock.runFor(48);

  for (const [name, x, y] of [
    ["street", -1366, 0],
    ["residential", 1366, -100],
    ["bridge", -683, 56],
    ["facade", -683, -176],
    ["mall", -683, 185],
  ]) {
    await p.evaluate(
      ([movementX, movementY]) =>
        window.dispatchEvent(
          new MouseEvent("mousemove", { movementX, movementY, buttons: 1 }),
        ),
      [x, y],
    );
    await shot(name);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
