import { chromium } from "playwright";
import assert from "node:assert/strict";
import { writeFile } from "node:fs/promises";
const browser = await chromium.launch({
  channel: "chrome",
  args: ["--enable-unsafe-swiftshader"],
});
try {
  const p = await browser.newPage({ viewport: { width: 1024, height: 640 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  // Monitor the game's final gain node without recording a microphone or system audio.
  await p.addInitScript(() => {
    const connect = AudioNode.prototype.connect;
    window.samples = [];
    AudioNode.prototype.connect = function (...args) {
      if (args[0] === this.context.destination && this instanceof GainNode) {
        const context = this.context;
        const probe = context.createScriptProcessor(2048, 1, 1);
        probe.onaudioprocess = (e) => {
          const a = e.inputBuffer.getChannelData(0);
          for (let i = 0; i < a.length; i += 2) window.samples.push(a[i]);
        };
        connect.call(this, probe);
        connect.call(probe, context.destination);
        window.sampleRate = context.sampleRate / 2;
      }
      return connect.apply(this, args);
    };
  });
  await p.goto(`http://127.0.0.1:${process.env.PORT || 5173}/`);
  await p.waitForSelector("#list .on");
  await p.screenshot({ path: "/tmp/sound-garage.jpg" });
  await p.click("#solo");
  await p.keyboard.down("ArrowUp");
  const level = async (label) => {
    await p.waitForTimeout(550);
    const value = await p.evaluate(() =>
      Math.max(...window.samples.slice(-4500).map(Math.abs)),
    );
    console.log(label, value);
    return value;
  };
  await p.waitForFunction(
    () => Number(document.querySelector("#km").textContent) > 100,
  );
  assert((await level("加速")) > 0.005);
  await p.keyboard.press("m");
  assert((await level("静音")) < 0.0001);
  await p.keyboard.press("m");
  assert((await level("恢复")) > 0.005);
  await p.keyboard.press("Escape");
  assert((await level("暂停")) < 0.0001);
  await p.click("#pausePanel .hot");
  await p.waitForFunction(
    () =>
      parseFloat(
        document.querySelector("#stats").textContent.split("圈").pop(),
      ) >= 10,
  );
  await p.keyboard.down("ArrowRight");
  await p.keyboard.down("Shift");
  await p.waitForSelector("#bottle1.ready", { timeout: 5000 });
  await p.keyboard.up("Shift");
  await p.keyboard.up("ArrowRight");
  await p.keyboard.up("ArrowUp");
  await p.waitForTimeout(100);
  await p.keyboard.down("ArrowUp");
  await p.keyboard.press("j");
  await p.screenshot({ path: "/tmp/sound-boost.jpg" });
  assert((await level("氮气")) > 0.005);
  await p.click("#soundRace");
  assert((await level("按钮静音")) < 0.0001);
  const { data, rate } = await p.evaluate(() => ({
    data: window.samples,
    rate: window.sampleRate,
  }));
  const peak = data.reduce((a, v) => Math.max(a, Math.abs(v)), 0);
  console.log("peak", peak);
  assert(peak < 1);
  if (process.env.CAPTURE) {
    const wav = Buffer.alloc(44 + data.length * 2);
    wav.write("RIFF");
    wav.writeUInt32LE(wav.length - 8, 4);
    wav.write("WAVEfmt ", 8);
    wav.writeUInt32LE(16, 16);
    wav.writeUInt16LE(1, 20);
    wav.writeUInt16LE(1, 22);
    wav.writeUInt32LE(rate, 24);
    wav.writeUInt32LE(rate * 2, 28);
    wav.writeUInt16LE(2, 32);
    wav.writeUInt16LE(16, 34);
    wav.write("data", 36);
    wav.writeUInt32LE(data.length * 2, 40);
    data.forEach((v, i) => wav.writeInt16LE(Math.round(v * 32767), 44 + 2 * i));
    await writeFile(process.env.CAPTURE, wav);
  }
  await p.click("#exit");
  await p.waitForSelector("#sound");
  assert.match(await p.innerText("#sound"), /关/);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
