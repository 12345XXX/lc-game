import { chromium } from "playwright";
import assert from "node:assert/strict";
import { mkdir, writeFile } from "node:fs/promises";
import { roster } from "./fight/game.ts";
const target = process.env.FIGHT_SHOTS || "/tmp/sun-fight";
await mkdir(target, { recursive: true });
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.setDefaultTimeout(10000);
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(
    (process.env.GAME_URL || "http://127.0.0.1:5173") + "/?telemetry",
  );
  await p.waitForSelector("#list .on");
  await p.click("#fight");
  await p.waitForSelector("#avatar");
  await p.evaluate(() => {
    window.addEventListener("fight-sample", ({ detail: g }) => {
      const a = g.p[0];
      window.seen = { id: a.id, t: a.t, m: a.move, hp: g.p[1].hp };
      if (!window.capture || a.id !== window.capture.id) return;
      for (const t of window.capture.frames) {
        if (a.t >= t && !window.capture.saved[t]) {
          const src = document
            .querySelector("#fight-mode")
            .shadowRoot.querySelector("#arena");
          window.capture.saved[t] = src.toDataURL("image/jpeg", 0.91);
        }
      }
    });
  });
  const capture = (id, frames) =>
    p.evaluate(
      ({ id, frames }) => {
        window.seen = null;
        window.capture = { id, frames, saved: {} };
      },
      { id, frames },
    );
  async function save(name) {
    await p.waitForFunction(() =>
      window.capture.frames.every((t) => window.capture.saved[t]),
    );
    const images = await p.evaluate(() => {
      const a = window.capture.saved;
      window.capture = null;
      return a;
    });
    for (const [t, url] of Object.entries(images))
      await writeFile(
        target + "/" + name + "-" + t + ".jpg",
        Buffer.from(url.split(",")[1], "base64"),
      );
  }
  for (let i = 0; i < roster.length; i++) {
    await p.click('[data-id="' + i + '"]');
    if (i === 0) await p.screenshot({ path: target + "/roster.jpg" });
    await capture(
      i,
      [
        [12, 46, 53],
        [9, 25],
        [14, 27],
        [9, 12],
        [7, 30],
        [10, 24],
        [14, 26],
        [11, 25],
        [15, 30],
      ][i],
    );
    await p.click('#moves [data-skill="4"]');
    await p.waitForFunction(
      (i) => window.seen?.id === i && window.seen.hp < 1000,
      i,
    );
    await save("ult" + i);
    console.log(roster[i].name, await p.innerText("#readout"));
    await p.click("#quit");
  }
  await p.click('[data-id="1"]');
  await p.click("#lab");
  await capture(1, [5, 10, 21]);
  await p.keyboard.press("u");
  await save("heavy");
  await p.click("#flip");
  await p.click("#box");
  await p.click("#pause");
  await p.keyboard.press("j");
  await p.click("button#next");
  await p.waitForFunction(() => window.seen.t === 1 && window.seen.m === 0);
  await p.click("#quit");
  await p.click("#back");
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
