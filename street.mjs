import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 740 },
  });
  page.on("pageerror", console.error);
  page.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await page.goto(`http://127.0.0.1:${process.env.PORT || 5173}/#street`);
  await page.waitForSelector("#tour button", { timeout: 9000 });
  for (let i = 0; i < (await page.locator("#tour button").count()) - 1; i++) {
    await page.locator("#tour button").nth(i).click();
    await page.waitForTimeout(350);
    await page.screenshot({
      path: "preview/street-" + i + ".jpg",
      quality: 90,
    });
  }
} finally {
  await browser.close();
}
