import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
const url = `http://127.0.0.1:${process.env.PORT || 5173}/`;
const errors = [];
try {
  const [host, visitor] = await Promise.all(
    [0, 1].map(async (i) => {
      const p = await b.newPage({ viewport: { width: 1024, height: 640 } });
      p.on("pageerror", (e) => errors.push(e.message));
      await p.goto(url);
      await p.locator("#list button").nth(i).click();
      return p;
    }),
  );
  await host.click("#choose");
  await host.locator("#routes button").nth(1).click();
  await host.click("#host");
  await host.waitForSelector("#lobby");
  await visitor.fill("#code", (await host.innerText("#room")).slice(-4));
  await visitor.click("#enter");
  await visitor.waitForSelector("#lobby");
  await host.click("#start");
  await Promise.all(
    [host, visitor].map(async (p) => {
      await p.waitForSelector("#hud");
      await p.keyboard.down("ArrowUp");
    }),
  );
  await host.waitForFunction(() =>
    document.querySelector("#pace").innerText.includes("豆包"),
  );
  const shot = async (name, p = host) => {
    console.log(name, await p.innerText("#pace"), await p.innerText("#stats"));
    await p.screenshot({ path: "/tmp/" + name + ".jpg" });
  };
  await shot("pair");
  await host.keyboard.up("ArrowUp");
  await host.waitForTimeout(820);
  await host.keyboard.down("ArrowUp");
  await host.waitForTimeout(2400);
  await shot("draft");
  await shot("ahead", visitor);
  await host.waitForTimeout(5800);
  await shot("wall-entry");
  await host.waitForTimeout(3100);
  for (let i = 0; i < 10; i++) {
    await shot("wall-" + i);
    await host.waitForTimeout(210);
  }
  await host.keyboard.down("ArrowRight");
  await host.waitForTimeout(1300);
  await host.keyboard.up("ArrowRight");
  await shot("steer-away");
  await visitor.close();
  await host.waitForFunction(() =>
    document.querySelector("#pace").innerText.includes("已退赛"),
  );
  await shot("alone");
  assert.match(await host.innerText("#stats"), /1 \/ 1 名/);
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
