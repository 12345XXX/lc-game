import * as T from "three";
import { paint } from "../model.ts";
import type { Place } from "./frontage.ts";
export function pavement(box: Place, rand: () => number) {
  const asphalt = paint(2048, 2048, (g: CanvasRenderingContext2D) => {
    const data = g.createImageData(2048, 2048);
    for (let i = 0; i < data.data.length; i += 4) {
      const v = 94 + (rand() + rand() - 1) * 55;
      data.data[i] = v;
      data.data[i + 1] = v - 1;
      data.data[i + 2] = v + 2;
      data.data[i + 3] = 255;
    }
    g.putImageData(data, 0, 0);
    for (let n = 0; n < 460; n++) {
      g.fillStyle = n % 2 ? "#17131d06" : "#ece2d807";
      g.fillRect(rand() * 2048, rand() * 2048, rand() * 230, rand() * 88);
    }
    for (let side of [-1, 1])
      for (let lane of [1.8, 5.4, 9.1, 13.3, 16.5])
        for (let k of [-1, 1]) {
          const y = 1024 + ((lane * side + 0.88 * k) * 2048) / 38;
          const grad = g.createLinearGradient(0, y - 26, 0, y + 26);
          grad.addColorStop(0, "#18152800");
          grad.addColorStop(0.5, "#1213242e");
          grad.addColorStop(1, "#18152800");
          g.fillStyle = grad;
          g.fillRect(0, y - 26, 2048, 52);
        }
    for (let i = 0; i < 60; i++) {
      let x = rand() * 2048,
        y = rand() * 2048;
      g.strokeStyle = "#18182160";
      g.lineWidth = rand() * 2.5;
      g.beginPath();
      g.moveTo(x, y);
      for (let j = 0; j < 30; j++) {
        x += rand() * 10;
        y += (rand() - 0.5) * 13;
        g.lineTo(x, y);
      }
      g.stroke();
    }
  });
  asphalt.wrapS = T.RepeatWrapping;
  asphalt.repeat.x = 11;
  box(48, -0.056, 0, 380, 0.1, 38, asphalt);
  const paving = paint(512, 512, (g) => {
    g.fillStyle = "#847f77";
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32)
      for (let x = -64; x < 512; x += 64) {
        const c = 155 + rand() * 29;
        g.fillStyle = "rgb(" + c + "," + (c - 3) + "," + (c - 6) + ")";
        g.fillRect(x + (y % 64), y, 63, 31);
      }
  });
  paving.wrapS = paving.wrapT = T.RepeatWrapping;
  paving.repeat.set(42, 1);
  const hatch = paint(256, 256, (g) => {
    g.fillStyle = "#3f3e3e";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "#898580";
    g.lineWidth = 4;
    for (let r of [35, 66, 102, 114, 123]) {
      g.beginPath();
      g.arc(128, 128, r, 0, 7);
      g.stroke();
    }
    g.fillStyle = "#767572";
    for (let x = 8; x < 256; x += 12)
      for (let y = 8; y < 256; y += 15)
        if (Math.hypot(x - 128, y - 128) < 108) g.fillRect(x, y, 5, 8);
  });
  const disk = new T.CircleGeometry(0.4, 32).rotateX(-Math.PI / 2);
  for (const k of [-1, 1]) {
    box(0, -0.04, k * 31, 265, 0.17, 6.45, paving);
    for (let i = -4; i < 6; i++) {
      box(i * 18 + 4, 0.009, k * 8.35, 1, 1, 1, hatch, 0, disk);
      const x = i * 15 + 1.75,
        z = k * 16.65;
      box(x, 0.011, z, 1, 0.007, 0.47, 0x454544);
      for (let j = 0; j < 13; j++)
        box(x - 0.46 + j * 0.075, 0.019, z, 0.027, 0.01, 0.43, 0x22232a);
    }
    for (let x = -64; x < 120; x += 1.2)
      box(x, 0.091, k * 17.57, 1.18, 0.2, 0.18, 0xb8b3a8);
  }
}
