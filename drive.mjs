import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  p.on("pageerror", console.error);
  await p.goto(`http://127.0.0.1:${process.env.PORT || 5173}`);
  await p.click("#solo");
  const down = (k) => p.keyboard.down(k),
    up = (k) => p.keyboard.up(k);
  await down("ArrowUp");
  const at = async (t) =>
    p.waitForFunction(
      (t) =>
        parseFloat(
          document.querySelector("#stats").textContent.split("圈").pop(),
        ) >= t,
      t,
    );
  const check = async (t, name) => {
    await at(t);
    console.log(name, await p.locator("#hud").innerText());
    await p.screenshot({ path: "/tmp/drive-" + name + ".jpg" });
  };
  await at(10);
  await down("ArrowRight");
  await down("Shift");
  await at(11.68);
  await up("Shift");
  await up("ArrowRight");
  await up("ArrowUp");
  await at(11.85);
  await down("ArrowUp");
  await check(11.98, "spray");
  assert.equal(await p.locator("#bottle1.ready").count(), 1);
  await down("Control");
  await at(12.68);
  await up("Control");
  await check(12.95, "boost");
  assert.match(await p.innerText("#use"), /喷射/);
  await p.keyboard.press("r", { delay: 90 });
  await p.waitForFunction(
    () => document.getElementById("action").innerText === "复位中",
    null,
    { timeout: 2000 },
  );
} finally {
  await browser.close();
}
