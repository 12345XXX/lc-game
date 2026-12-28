import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const [a, b] = await Promise.all(
    [0, 1].map(async () => {
      const p = await browser.newPage({
        viewport: { width: 1100, height: 700 },
      });
      p.on("pageerror", console.error);
      p.on("console", (m) => {
        if (m.type() === "error") console.error(m.text());
      });
      await p.goto("http://127.0.0.1:5173");
      await p.waitForSelector("#list .on", { timeout: 8000 });
      return p;
    }),
  );
  await a.waitForTimeout(700);
  await a.screenshot({ path: "/tmp/lc-home.jpg" });
  await a.click("#host");
  await a.waitForSelector("#lobby");
  const code = (await a.innerText("#room")).slice(-4);
  await b.click("#list button:nth-child(2)");
  await b.fill("#code", code);
  await b.click("#enter");
  await a.waitForFunction(() =>
    document.querySelector("#names").innerText.includes("豆包"),
  );
  console.log(await a.innerText("#names"));
  await a.keyboard.press("Space");
  await Promise.all([a, b].map((p) => p.keyboard.down("ArrowUp")));
  await a.waitForFunction(
    () => Number(document.getElementById("km").innerText) > 45,
    null,
    { timeout: 15000 },
  );
  await a.screenshot({ path: "/tmp/lc-race.jpg" });
  console.log(await a.innerText("#stats"), await b.innerText("#speed"));
  await b.screenshot({ path: "/tmp/lc-bean.jpg" });
} finally {
  await browser.close();
}
