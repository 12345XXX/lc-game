import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const errors = [];
try {
  const [a, b] = await Promise.all(
    [0, 1].map(async (i) => {
      const p = await browser.newPage({
        viewport: { width: 1152, height: 648 },
      });
      p.setDefaultTimeout(12000);
      p.on("pageerror", (err) => errors.push(err));
      await p.goto(
        (process.env.GAME_URL || "http://127.0.0.1:5173") + "/?telemetry",
      );
      await p.waitForSelector("#list .on");
      await p.click("#fight");
      await p.click('[data-id="' + (i ? 8 : 0) + '"]');
      await p.evaluate(() =>
        window.addEventListener(
          "fight-sample",
          ({ detail: g }) => (window.game = g),
        ),
      );
      return p;
    }),
  );
  await a.click("#hostFight");
  await a.waitForFunction(() =>
    /格斗房 \d{4}/.test(
      document.querySelector("#fight-mode").shadowRoot.querySelector("#status")
        .textContent,
    ),
  );
  const code = (await a.innerText("#status")).match(/\d{4}/)[0];
  await b.fill("#pin", code);
  await b.click("#joinFight");
  await Promise.all(
    [a, b].map((p) =>
      p.waitForFunction(() => window.game && !window.game.pause),
    ),
  );
  await a.keyboard.press("Space");
  await Promise.all(
    [a, b].map((p) =>
      p.waitForFunction(
        () =>
          window.game.p[1].hp < 1000 &&
          !window.game.p[1].down &&
          !window.game.freeze,
      ),
    ),
  );
  await b.keyboard.press("Space");
  await Promise.all(
    [a, b].map((p) => p.waitForFunction(() => window.game.p[0].hp < 1000)),
  );
  await a.waitForFunction(() => window.game.tick > 290);
  let first;
  for (const p of [a, b]) {
    const health = await p.evaluate(() =>
      window.game.p.map((p) => [p.id, p.hp]),
    );
    console.log(health);
    assert.deepEqual(
      health.map(([id]) => id),
      [0, 8],
    );
    if (p === a) first = health;
    else assert.deepEqual(health, first);
  }
  await a.click("#quit");
  await b.waitForSelector("#cards");
  for (const p of [a, b]) {
    await p.click("#back");
    await p.waitForSelector("#garage");
    for (let j = 0; j < 2; j++) {
      await p.click("#fight");
      await p.click("#back");
    }
    await p.click("#solo");
    await p.waitForSelector("#hud");
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
