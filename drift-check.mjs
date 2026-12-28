import { chromium } from "playwright";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  p.on("pageerror", console.error);
  await p.goto(`http://127.0.0.1:${process.env.PORT || 5173}`);
  await p.click("#solo");
  await p.keyboard.down("w");
  await p.waitForFunction(
    () => document.getElementById("center").innerText === "GO!",
    null,
    { timeout: 14000 },
  );
  await p.waitForTimeout(1450);
  await p.evaluate(() => {
    window.samples = [];
    let last = performance.now();
    function sample(t) {
      samples.push([
        t - last,
        document.getElementById("action").innerText,
        document.querySelector("#km").innerText,
      ]);
      last = t;
      requestAnimationFrame(sample);
    }
    requestAnimationFrame(sample);
  });
  await p.keyboard.down("Shift");
  for (const key of ["d", "a", "d", "a"]) {
    await p.keyboard.down(key);
    await p.waitForTimeout(430);
    await p.keyboard.up(key);
  }
  await p.keyboard.up("Shift");
  await p.waitForTimeout(900);
  const samples = await p.evaluate(() => samples);
  const sorted = samples
    .slice(1)
    .map((x) => x[0])
    .sort((a, b) => a - b);
  console.log({
    frames: sorted.length,
    avg: sorted.reduce((a, b) => a + b) / sorted.length,
    median: sorted[sorted.length >> 1],
    p95: sorted[Math.floor(sorted.length * 0.95)],
    states: samples.filter((x, i) => x[1] !== samples[i - 1]?.[1]),
  });
} finally {
  await browser.close();
}
