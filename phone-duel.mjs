import { dragonGate } from "./dragon-access.ts";
const testPin = "0009",
  gate = dragonGate(testPin);
// Two mobile clients and the authoritative physics share an in-memory match.
// No HTTP or WebSocket listener. This does not simulate network latency.
import { chromium } from "playwright";
import { offline } from "./offline.mjs";
import { create, blank } from "./race.ts";
import { stepGrid, enqueue } from "./grid.ts";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const racers = [],
  peers = [];
let rush = false;
let started = false,
  tick = -180,
  timer;
try {
  const pages = [];
  const errors = [];
  for (const [id, width] of [
    [1, 390],
    [2, 360],
  ]) {
    const page = await browser.newPage({
      isMobile: true,
      hasTouch: true,
      viewport: { width, height: 780 },
    });
    pages.push(page);
    page.on(
      "pageerror",
      (e) => errors.push(e.message) && console.log(e.message),
    );
    await offline(page);
    await page.routeWebSocket("wss://kart.invalid/race", (ws) => {
      ws.onMessage((raw) => {
        const msg = JSON.parse(raw);
        if (msg.car !== undefined) {
          const error = gate(msg.car, msg.pin, String(id));
          if (error) return ws.send(JSON.stringify({ error }));
          if (!peers.length) rush = msg.rush === true;
          peers.push(ws);
          racers.push({
            id,
            grid: id,
            car: msg.car,
            s: create(id - 1, msg.car, 1, rush),
            input: blank(),
            ack: 0,
            pending: [],
            time: 0,
            laps: [],
          });
          ws.send(JSON.stringify({ id, code: "1234", track: 1, rush }));
        } else if (msg.start) {
          started = true;
        } else if (msg.seq) enqueue(racers[id - 1], msg, started && tick > 0);
      });
    });
    await page.goto("https://kart.invalid/");
    await page.waitForSelector("#list .on");
  }
  const [host, guest] = pages;
  timer = setInterval(() => {
    if (started && ++tick > 0) {
      for (const p of racers) {
        if (p.pending.length) {
          p.input = p.pending.shift();
          p.ack = p.input.seq;
        }
      }
      stepGrid(racers, tick, 1);
    }
    if (tick % 3 === 0) {
      const snap = JSON.stringify({
        tick,
        started,
        track: 1,
        players: racers.map(({ pending, input, ...p }) => p),
      });
      for (const ws of peers) ws.send(snap);
    }
  }, 1000 / 60);
  await host.tap("#choose");
  await host.tap("#routes button:nth-child(2)");
  const dragon = process.argv.includes("--dragon");
  const flight = dragon || process.argv.includes("--flight");
  if (flight)
    await host
      .getByRole("button", { name: dragon ? /金龙/ : /Roadster/ })
      .tap();
  if (process.argv.includes("--rush")) await host.tap("#rush");
  await host.tap("#host");
  if (dragon) {
    await host.fill("#dragonPin", testPin);
    await host.tap("#lockGo");
  }
  await host.waitForSelector("#lobby");
  await guest.tap("#list button:nth-child(3)");
  await guest.fill("#code", "1234");
  await guest.tap("#enter");
  await guest.waitForSelector("#lobby");
  if (process.argv.includes("--rush")) {
    assert(rush);
    assert.match(await guest.innerText("#roomTrack"), /狂飙/);
  }
  await host.tap("#start");
  await host.waitForFunction(
    () => +document.querySelector("#km").textContent > 40,
  );
  if (rush) {
    for (const p of pages) {
      assert(!(await p.isVisible("[data-key=ArrowDown]")));
      assert.match(await p.innerText("#stats"), /狂飙/);
    }
  }
  if (flight) {
    await host.tap("#ability");
    await host.waitForFunction(
      (label) => document.querySelector("#message").textContent.includes(label),
      dragon ? "龙腾" : "飞越中",
    );
    assert.equal(racers[0].s.car, dragon ? 7 : 6);
    // The local HUD predicts activation before the match receives the input.
    for (let n = 0; !racers[0].s.active && n < 60; n++)
      await new Promise((resolve) => setTimeout(resolve, 16));
    assert(racers[0].s.active > 0);
    await Promise.all(
      pages.map((p, i) =>
        p.screenshot({
          path:
            (dragon ? "/tmp/dragon-duel-" : "/tmp/roadster-duel-") + i + ".jpg",
        }),
      ),
    );
    await host.waitForFunction(
      () => !document.querySelector("#ability").classList.contains("live"),
    );
    // Client prediction may reach touchdown before the next 20 Hz snapshot.
    const landingTick = tick + racers[0].s.active;
    assert(racers[0].s.active <= 6);
    for (let n = 0; tick < landingTick + 3 && n < 30; n++)
      await new Promise((resolve) => setTimeout(resolve, 16));
    assert(tick >= landingTick + 3);
    assert.equal(racers[0].s.active, 0);
    assert.equal(await host.locator("#ability.live").count(), 0);
    assert(racers[0].s.cooldown > 0);
    console.log(dragon ? "Dragon landed" : "Roadster landed", racers[0].s.d);
  } else {
    await host.tap("#ability");
    await Promise.all([
      host.waitForFunction(() =>
        document.querySelector("#message").textContent.includes("命中 P2"),
      ),
      guest.waitForFunction(() =>
        document.querySelector("#message").textContent.includes("P1 · 震地"),
      ),
    ]);
    await Promise.all(
      pages.map((p, i) =>
        p.screenshot({ path: "/tmp/kart-duel-" + i + ".jpg" }),
      ),
    );
    assert(racers[1].s.immunity > 0);
    console.log(racers.map((p) => [p.grid, p.s.hit, p.s.loss, p.s.cooldown]));
  }
  assert.deepEqual(errors, []);
} finally {
  clearInterval(timer);
  await browser.close();
}
