import { chromium } from "playwright";
import assert from "node:assert/strict";
const url = `http://127.0.0.1:${process.env.PORT || 5173}/`;
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const errors = [];
  const [a, b] = await Promise.all(
    [0, 1].map(async (i) => {
      const page = await browser.newPage({
        viewport: { width: 960, height: 600 },
      });
      page.on("pageerror", (e) => errors.push(e.message));
      await page.goto(url);
      await page.click("#choose");
      await page
        .locator("#routes button")
        .nth(i ? 4 : 1)
        .click();
      await page
        .locator("#list button")
        .nth(i ? 3 : 4)
        .click();
      return page;
    }),
  );
  await a.click("#host");
  await a.waitForSelector("#lobby");
  const room = await a.innerText("#room");
  await b.fill("#code", room.slice(-4));
  await b.click("#enter");
  await b.waitForSelector("#lobby");
  for (const p of [a, b])
    assert.match(await p.innerText("#roomTrack"), /海风湾/);
  await a.click("#start");
  await Promise.all(
    [a, b].map(async (p) => {
      await p.waitForSelector("#hud");
      await p.keyboard.down("ArrowUp");
      await p.waitForSelector("#result", { timeout: 310000 });
      await p.keyboard.up("ArrowUp");
    }),
  );
  await Promise.all(
    [a, b].map((p) =>
      p.waitForFunction(
        () => !document.querySelector("#board").innerText.includes("圈"),
      ),
    ),
  );
  const places = await Promise.all([a, b].map((p) => p.innerText("#place")));
  assert.deepEqual(places.sort(), ["第 1 / 2 名", "第 2 / 2 名"]);
  console.log(await a.innerText("#result"), await b.innerText("#result"));
  await a.screenshot({ path: "/tmp/d4ad-multi.jpg" });
  await a.click("#rematch");
  await a.waitForSelector("#rematch:disabled");
  await b.click("#rematch");
  for (const p of [a, b]) {
    await p.waitForSelector("#lobby");
    assert.equal(await p.innerText("#room"), room);
  }
  await a.click("#start");
  await b.waitForSelector("#hud");
  await a.close();
  await b.waitForTimeout(900);
  await b.click("#exit");
  await b.click("#recordsOpen");
  assert.equal(await b.locator("#log details").count(), 1);
  assert.match(await b.innerText("#recordTitle"), /海风湾/);
  assert.deepEqual(errors, []);
  console.log("选图同步、名次、同房再赛、房主退出、按图存档通过");
} finally {
  await browser.close();
}
