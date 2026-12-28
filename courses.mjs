import { chromium } from "playwright";
import { tracks } from "./tracks.ts";
import assert from "node:assert/strict";

const url = `http://127.0.0.1:${process.env.PORT || 5173}/?telemetry`;
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 600 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  const speed = Number(process.env.CLOCK_RATE || 1);
  if (speed !== 1)
    await p.addInitScript((rate) => {
      const now = performance.now.bind(performance);
      performance.now = () => now() * rate;
    }, speed);
  await p.goto(url);
  await p.click("#choose");
  await p.screenshot({ path: "/tmp/d4ad-picker.jpg" });
  assert.equal(await p.locator("#routes button").count(), 7);
  await p.keyboard.press("Escape");
  for (const t of tracks.slice(1)) {
    if (process.env.COURSE && Number(process.env.COURSE) !== t.id) continue;
    await p.click("#choose");
    await p.locator("#routes button").nth(t.id).click();
    assert.equal(await p.innerText("#trackTitle"), t.name);
    await p.click("#visit");
    await p.waitForSelector("#tour");
    for (let j = 0; j < 3; j++) {
      await p.locator("#tour button").nth(j).click();
      await p.evaluate(
        () =>
          new Promise((done) =>
            requestAnimationFrame(() => requestAnimationFrame(() => done())),
          ),
      );
      await p.screenshot({ path: "/tmp/d4ad-view-" + t.id + "-" + j + ".jpg" });
    }
    await p.keyboard.press("Escape");
    await p.click("#recordsOpen");
    assert.equal(await p.locator("#log details").count(), 0);
    await p.keyboard.press("Escape");
    await p
      .locator("#list button")
      .nth(t.id - 1)
      .click();
    await p.evaluate(
      ({ L, corners }) => {
        const keys = new Set();
        const route = [0, 1, 2].flatMap((n) =>
          corners.map((c) => ({ ...c, d: c.d + n * L })),
        );
        let contact = 0,
          prev = false;
        window.addEventListener("lap-sample", ({ detail: s }) => {
          if (s.contact && !prev) contact++;
          prev = !!s.contact;
          window.runData = {
            track: s.track,
            car: s.car,
            contact,
            d: s.d,
            tick: s.tick,
          };
          while (route.length && route[0].d < s.d - 20) route.shift();
          const delta = route.length ? route[0].d - s.d : Infinity;
          const drift = delta < 32;
          const turn = drift
            ? route[0].dir
            : Math.abs(s.lane + s.yaw * 5) > 1.65
              ? -Math.sign(s.lane + s.yaw * 5)
              : 0;
          const wanted = new Set(
            [
              !(s.shots && s.gasHeld && !drift) && "ArrowUp",
              turn === 1 && "ArrowRight",
              turn === -1 && "ArrowLeft",
              drift && "ShiftLeft",
              delta > 160 && s.tanks && !s.boost && "ControlLeft",
            ].filter(Boolean),
          );
          for (const code of keys)
            if (!wanted.has(code)) {
              window.dispatchEvent(new KeyboardEvent("keyup", { code }));
              keys.delete(code);
            }
          for (const code of wanted)
            if (!keys.has(code)) {
              window.dispatchEvent(new KeyboardEvent("keydown", { code }));
              keys.add(code);
            }
        });
      },
      { L: t.L, corners: t.corners },
    );
    await p.click("#solo");
    if (t.id === 1) {
      await p.keyboard.press("Escape");
      await p.waitForSelector("#pausePanel");
      const frozen = await p.innerText("#stats");
      await p.waitForTimeout(400);
      assert.equal(await p.innerText("#stats"), frozen);
      await p.click("#pausePanel .hot");
      await p.evaluate(() =>
        window.dispatchEvent(new KeyboardEvent("keydown", { code: "ArrowUp" })),
      );
      console.log("暂停与继续通过");
    }
    await p.waitForFunction(() => window.runData?.d > 44);
    await p.screenshot({ path: "/tmp/d4ad-track-" + t.id + ".jpg" });
    if (process.argv.includes("--views")) {
      await p.click("#exit");
      continue;
    }
    await p.waitForSelector("#result", { timeout: 320000 });
    const result = await p.evaluate(() => window.runData);
    assert.equal(result.track, t.id);
    assert.equal(result.car, t.id - 1);
    assert(result.d >= t.finish);
    console.log(t.name, await p.innerText("#total"), result);
    await p.click("#leaveResult");
    await p.click("#recordsOpen");
    assert.equal(await p.locator("#log details").count(), 1);
    await p.keyboard.press("Escape");
    if (t.id === 1) {
      await p.click("#solo");
      await p.waitForFunction(() =>
        document.querySelector("#pace").innerText.includes("你落后"),
      );
      await p.waitForFunction(
        () =>
          parseInt(
            document.querySelector("#pace").innerText.match(/\d+/)?.[0] ?? "0",
          ) > 15,
      );
      await p.screenshot({ path: "/tmp/d4ad-ghost.jpg" });
      await p.click("#pause");
      await p.uncheck("#ghostToggle");
      await p.click("#pausePanel .hot");
      await p.waitForSelector("#pace", { state: "hidden" });
      await p.click("#pause");
      await p.check("#ghostToggle");
      await p.click("#pausePanel .hot");
      await p.waitForSelector("#pace");
      await p.click("#exit");
      await p.locator("#list button").nth(1).click();
      await p.click("#solo");
      await p.waitForSelector("#pace");
      assert.match(await p.innerText("#pace"), /首圈记录中/);
      await p.click("#exit");
      console.log("同车重进影子、开关、换车隔离通过");
    }
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
