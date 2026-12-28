import { chromium } from "playwright";
import { corners, L } from "./race.ts";
import assert from "node:assert/strict";
const count = process.argv.includes("--one") ? 1 : 3;
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1152, height: 648 } });
  p.on("pageerror", console.error);
  p.on("console", (msg) => {
    if (msg.type() === "log") console.log(msg.text());
  });
  await p.goto(`http://127.0.0.1:${process.env.PORT || 5173}/?telemetry`);
  await p.evaluate(
    ({ corners, L, count }) => {
      const down = new Set();
      function drive(gas, turn, shift = false, boost = false) {
        const wanted = new Set(
          [
            gas && "ArrowUp",
            turn === 1 && "ArrowRight",
            turn === -1 && "ArrowLeft",
            shift && "ShiftLeft",
            boost && "ControlLeft",
          ].filter(Boolean),
        );
        for (const code of down)
          if (!wanted.has(code)) {
            window.dispatchEvent(new KeyboardEvent("keyup", { code }));
            down.delete(code);
          }
        for (const code of wanted)
          if (!down.has(code)) {
            window.dispatchEvent(new KeyboardEvent("keydown", { code }));
            down.add(code);
          }
      }
      let prev = {},
        index = 0,
        start = null,
        laps = [],
        last = 0,
        events = [],
        wall = 0;
      const routes = [0, 1, 2].flatMap((n) =>
        corners
          .slice(0, 12)
          .map((v) => ({ ...v, d: v.d + L * n, mode: (n + v.index - 1) % 3 })),
      );
      window.addEventListener("lap-sample", ({ detail: s }) => {
        if (s.tick <= 0) {
          drive(true, 0);
          return;
        }
        if (s.contact && !prev.contact) wall++;
        if (s.cutTime && !prev.cutTime) events.push("cut");
        if (s.chain && s.chain !== prev.chain) events.push("jet" + s.chain);
        if (s.d >= L * (1 + laps.length)) {
          const summary = {
            lap: laps.length + 1,
            time: (s.tick - last) / 60,
            wall,
            events,
          };
          console.log(JSON.stringify(summary));
          laps.push(summary);
          last = s.tick;
          events = [];
          wall = 0;
          if (laps.length === count) window.completedLaps = laps;
        }
        prev = s;
        const corner = routes[index];
        if (!corner) return drive(true, 0);
        const delta = corner.d - s.d;
        const dir = corner.dir;
        if (delta > 32) {
          const turn =
            Math.abs(s.lane + s.yaw * 5) > 1.65
              ? -Math.sign(s.lane + s.yaw * 5)
              : 0;
          return drive(true, turn, false, delta > 188 && s.tanks && !s.boost);
        }
        if (delta > -21 && start === null) return drive(true, dir, true);
        start ??= s.tick;
        const t = s.tick - start;
        if (t < 6) return drive(true, -dir);
        if (corner.mode === 2) {
          if (t < 12) return drive(true, -dir, true);
          if (t < 17) return drive(false, 0);
        } else {
          if (t < 15) return drive(false, dir, true);
          if (t < 22) return drive(true, -dir);
          if (corner.mode === 1) {
            if (t < 31) return drive(false, dir, true);
            if (t < 37) return drive(true, -dir);
            if (t < 43) return drive(false, 0);
          } else if (t < 28) return drive(false, 0);
        }
        drive(true, 0);
        if (t >= (corner.mode === 1 ? 49 : corner.mode === 2 ? 23 : 34)) {
          console.log(
            [
              index,
              corner.mode,
              Math.round(s.d),
              s.chain,
              s.contact,
              Math.round(s.v * 3.6),
            ].join(" "),
          );
          index++;
          start = null;
        }
      });
    },
    { corners, L, count },
  );
  await p.click("#solo");
  if (count === 1) {
    await p.waitForFunction(
      () => document.getElementById("message").textContent.includes("双喷！"),
      null,
      { timeout: 35000 },
    );
    await p.screenshot({ path: "/tmp/lc-double.jpg" });
    await p.waitForFunction(
      () => document.getElementById("message").textContent.includes("连喷"),
      null,
      { timeout: 60000 },
    );
    await p.screenshot({ path: "/tmp/lc-chain.jpg" });
  }
  await p.waitForFunction(() => window.completedLaps, null, { timeout: 420000 });
  const laps = await p.evaluate(() => window.completedLaps);
  assert.equal(laps.length, count);
  for (const key of ["jet2", "jet3", "cut"])
    assert(laps.some((l) => l.events.includes(key)));
  if (count === 3) {
    await p.waitForSelector("#result");
    await p.screenshot({ path: "/tmp/d4ad-finish.jpg" });
    console.log(await p.innerText("#result"));
    assert.equal(await p.locator("#splits .scoreRow").count(), 3);
    const total = await p.innerText("#total");
    await p.click("#rematch");
    await p.waitForSelector("#hud");
    assert.match(await p.innerText("#stats"), /1 \/ 3 圈/);
    await p.click("#exit");
    await p.click("#recordsOpen");
    assert.equal(await p.locator("#log details").count(), 1);
    assert((await p.innerText("#personal")).includes(total));
    await p.click("#log summary");
    assert.equal(await p.locator("#log .scoreRow span").count(), 3);
    console.log("单人重赛、退出、刷新后历史通过");
  }
} finally {
  await browser.close();
}
