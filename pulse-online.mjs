import { chromium } from "playwright";
import assert from "node:assert/strict";
const chrome = await chromium.launch({
  channel: "chrome",
  args: [
    "--enable-unsafe-swiftshader",
    "--disable-background-timer-throttling",
    "--disable-renderer-backgrounding",
  ],
});
const errors = [];
try {
  const [a, b] = await Promise.all(
    [0, 1].map(async (i) => {
      const p = await chrome.newPage({
        viewport: { width: 1100, height: 720 },
      });
      p.setDefaultTimeout(13000);
      p.on("pageerror", (e) => errors.push(e));
      p.on("console", (m) => {
        if (m.type() === "error") errors.push(m.text());
      });
      await p.goto("http://127.0.0.1:5193/?telemetry");
      await p.click("#pulseMode");
      await p.waitForSelector(".hostPulse");
      await p.evaluate(() => {
        window.framesSeen = [];
        window.addEventListener("pulse-sample", (e) => {
          window.s = e.detail;
          framesSeen.push(s);
        });
      });
      return p;
    }),
  );
  const pages = [a, b];
  const both = (fn) => Promise.all(pages.map(fn));
  await a.click(".hostPulse");
  await a.waitForFunction(() =>
    /房间 \d{4}/.test(document.querySelector("#pulseArena h2").textContent),
  );
  const pin = (await a.innerText("#pulseArena h2")).slice(-4);
  await b.fill(".pin", pin);
  await b.click(".joinPulse");
  await both((p) =>
    p.waitForFunction(() =>
      document
        .querySelector("#pulseArena .details")
        .textContent.includes("2 人"),
    ),
  );
  const ready = async (round) => {
    await both((p) => p.click("#pulseArena .ready"));
    await both((p) => p.waitForFunction((n) => window.s?.round === n, round));
    await both((p) =>
      p.evaluate(() => {
        if (s.team.length !== 2 || s.player.z !== 42) throw Error("start");
      }),
    );
  };
  await ready(1);
  await a.screenshot({ path: "/tmp/coop-hall.jpg" });
  await a.keyboard.down("w");
  await b.keyboard.press("f");
  await b.waitForFunction(() => s.player.z < 17 && s.team[0].player.z < 35);
  await b.keyboard.down("Space");
  await a.waitForFunction(() => s.player.z < 16);
  await a.keyboard.up("w");
  await a.screenshot({ path: "/tmp/coop-street.jpg" });
  await a.keyboard.down("Space");
  const aim = async (p) =>
    p.evaluate(() => {
      if (!s.time) return false;
      if (s.player.z > 16.35) {
        window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyF" }));
        window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyF" }));
        return true;
      }
      const target = s.bots
        .filter((b) => b[2] && !b[3])
        .sort(
          (a, b) =>
            Math.hypot(s.player.x - a[0], s.player.z - a[1]) -
            Math.hypot(s.player.x - b[0], s.player.z - b[1]),
        )[0];
      if (target) {
        const d =
          Math.atan2(s.player.x - target[0], s.player.z - target[1]) - s.yaw;
        window.dispatchEvent(
          new MouseEvent("mousemove", {
            buttons: 1,
            movementX: Math.round(
              -Math.atan2(Math.sin(d), Math.cos(d)) / 0.0023,
            ),
          }),
        );
      }
      return true;
    });
  for (let i = 0; i < 115; i++) {
    await both(aim);
    if (i === 10) await b.screenshot({ path: "/tmp/coop-action.jpg" });
    if (await a.isVisible("#pulseArena .ready")) break;
    await a.waitForTimeout(400);
  }
  await both((p) => p.keyboard.up("Space"));
  await both((p) => p.waitForSelector("#pulseArena .ready"));
  const result = await both((p) =>
    p.evaluate(() => ({
      title: document.querySelector("#pulseArena h2").textContent,
      score: s.score,
      hits: s.hits,
      lost: s.lost,
      valid: framesSeen.every((f) => f.valid),
      sawMate: framesSeen.some((f) =>
        f.team.some((o) => o.slot !== f.slot && o.score > 0),
      ),
    })),
  );
  console.log(result, errors);
  assert.equal(result[0].title, result[1].title);
  assert.equal(
    result[0].title,
    "团队 " + (result[0].score + result[1].score) + " 分",
  );
  assert(result.every((r) => r.score > 0 && r.valid && r.sawMate));
  await ready(2);
  await a.keyboard.press("p");
  await a.click("#pulseArena .leave");
  await b.waitForFunction(() => s.team.length === 1);
  await b.keyboard.press("p");
  await b.click("#pulseArena .back");
  await a.click("#pulseArena .back");
  await both((p) => p.waitForSelector("#garage"));
  assert.deepEqual(errors, []);
  console.log("replay, disconnect, exit OK");
} finally {
  await chrome.close();
}
