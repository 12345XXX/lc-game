import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  p.on("pageerror", (e) => {
    errors.push(e);
    console.error(e);
  });
  p.setDefaultTimeout(6000);
  await p.goto(
    (process.env.GAME_URL || `http://127.0.0.1:${process.env.PORT || 5173}`) + "/?telemetry",
  );
  await p.waitForSelector("#list .on");
  await p.click("#fight");
  await p.waitForSelector("#avatar");
  const shot = async (name) =>
    p.screenshot({ path: "/tmp/fight-" + name + ".jpg", quality: 90 });
  await p.waitForTimeout(300);
  await shot("select");
  await p.click("#lab");
  await p.waitForTimeout(180);
  await shot("lab");
  await p.keyboard.press("Space");
  await p.waitForTimeout(780);
  await shot("rocket");
  await p.click("#quit");
  if (process.argv.includes("--view")) process.exitCode = 0;
  else {
    for (let n = 0; n < (process.argv.includes("--one") ? 1 : 3); n++) {
      await p.click('[data-id="' + [0, 7, 8][n] + '"]');
      await p.evaluate((n) => {
        let seed = 123 + n;
        Math.random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
        window.sample = {
          shots: [],
          turns: [],
          serial: 0,
          maxCombo: [0, 0],
          freeze: 0,
          frames: 0,
          dropped: 0,
          last: 0,
        };
        const sample = window.sample;
        let held = new Set(),
          next = 0,
          index = 0;
        function input(keys) {
          const want = new Set(keys);
          for (const code of held)
            if (!want.has(code))
              window.dispatchEvent(new KeyboardEvent("keyup", { code }));
          for (const code of want)
            if (!held.has(code))
              window.dispatchEvent(new KeyboardEvent("keydown", { code }));
          held = want;
        }
        function drive({ detail: g }) {
          const [a, b] = g.p,
            t = g.tick;
          sample.frames++;
          if (sample.last && t > sample.last + 2) sample.dropped++;
          if (g.freeze) sample.freeze++;
          sample.last = t;
          g.p.forEach(
            (p, i) =>
              (sample.maxCombo[i] = Math.max(sample.maxCombo[i], p.combo)),
          );
          if (g.winner >= 0) {
            input([]);
            sample.done = true;
            sample.winner = g.winner;
            sample.time = t / 60;
            window.removeEventListener("fight-sample", drive);
            return;
          }
          if (g.ko || g.pause) {
            if (g.ko && !sample.turns[g.round - 1])
              sample.turns.push([a.id, b.id, a.hp, b.hp, t]);
            input([]);
            return;
          }
          if (a.t === 1 && a.move >= 0) sample.shots.push([a.id, a.move]);
          sample.serial = g.serial;
          const f = a.x < b.x ? "ArrowRight" : "ArrowLeft",
            back = a.x < b.x ? "ArrowLeft" : "ArrowRight",
            d = Math.abs(a.x - b.x);
          if (a.stun || a.down) {
            input([]);
            return;
          }
          if (t >= next && a.move < 0) {
            const hit =
              a.energy >= 200 && (d < 148 || [0, 2, 6, 8].includes(a.id))
                ? "Space"
                : d > 215
                  ? [0, 2, 6, 8].includes(a.id)
                    ? "KeyA"
                    : ""
                  : ["KeyJ", "KeyU", "KeyA", "KeyD", "KeyK", "KeyI", "KeyS"][
                      index++ % 7
                    ];
            input(hit ? [hit] : [f]);
            next = t + (hit ? 9 : 2);
          } else if (a.hit && a.move === 0) {
            input(["KeyU"]);
          } else if (a.hit && a.move === 2) {
            input(["KeyA"]);
          } else input(a.move >= 0 ? [] : [d > 100 ? f : back]);
        }
        window.addEventListener("fight-sample", drive);
      }, n);
      await p.click("#cpu");
      await p.waitForFunction(() => window.sample.done, undefined, {
        timeout: 335000,
      });
      const s = await p.evaluate(() => window.sample);
      console.log(
        n,
        s.turns,
        s.time,
        "winner",
        s.winner,
        "hits",
        s.serial,
        "actions",
        s.shots.length,
        "maxCombo",
        s.maxCombo,
        "freeze%",
        Math.round((s.freeze * 100) / s.frames),
        "longFrames",
        s.dropped,
      );
      assert(s.turns.length >= 3);
      assert.equal(
        await p.locator(".scores > div").count(),
        s.turns.length + 1,
      );
      await shot("result-" + n);
      await p.click("#selectAgain");
    }
  }
  await p.click("#back");
  await p.waitForSelector("#garage");
  assert.equal(errors.length, 0);
} finally {
  await browser.close();
}
