import * as T from "three";
import { label, paint } from "../model.ts";
import type { Place } from "./frontage.ts";

export function hall(box: Place) {
  const ink = 0x122238,
    metal = 0x778898;
  const teal = new T.MeshBasicMaterial({ color: 0x53ffdf });
  const light = new T.MeshBasicMaterial({ color: 0xfff8de });
  const sign = (text: string) =>
    new T.MeshBasicMaterial({ map: label(text, "#101f34", "#78ffe4") });
  const tile = paint(512, 512, (g) => {
    const grad = g.createLinearGradient(0, 0, 512, 400);
    grad.addColorStop(0, "#485567");
    grad.addColorStop(0.62, "#737f8e");
    grad.addColorStop(1, "#445064");
    g.fillStyle = grad;
    g.fillRect(0, 0, 512, 512);
    g.strokeStyle = "#1f2e40";
    for (let i = 0; i < 512; i += 64)
      for (let j = 0; j < 512; j += 64) g.strokeRect(i, j, 64, 64);
  });
  box(0, 0, 40.3, 16, 0.18, 12, tile);
  box(0, 5.55, 40.25, 16, 0.3, 12, ink);
  box(0, 2.7, 46, 16, 5.4, 0.35, ink);
  box(0, 2.8, 45.75, 7, 1.4, 0.1, sign("冠捷大厦   /   01"));
  box(0, 4.8, 34.6, 16, 1.6, 0.5, ink);
  box(0, 4.76, 34.91, 6.2, 1, 0.1, sign("冠捷大厦  ·  竞技大厅"));
  box(0, 4.76, 34.26, 6, 1, 0.1, sign("冠 捷 大 厦"));
  box(0, 0.033, 25.7, 7.6, 0.08, 17.5, tile);
  for (const side of [-1, 1]) {
    box(side * 7.95, 2.7, 40.3, 0.3, 5.4, 12, ink);
    box(side * 5.94, 2.25, 34.6, 4.06, 4.5, 0.55, metal);
    box(side * 5.94, 2.22, 34.94, 3.65, 4.1, 0.22, ink);
    box(
      side * 5.94,
      2.35,
      35.09,
      2.67,
      1.22,
      0.07,
      sign(side === 1 ? "01   /   出战" : "PULSE"),
    );
    box(side * 3.92, 2.05, 35, 0.12, 4.1, 0.18, teal);
    box(side * 3.87, 0.54, 25.8, 0.18, 1.06, 17.65, ink);
    box(side * 3.87, 1.07, 25.8, 0.19, 0.055, 17.65, teal);
    box(side * 3.6, 0.106, 30.8, 0.09, 0.024, 27.4, teal);
    for (let i = 0; i < 6; i++) {
      const z = 35.65 + i * 1.85;
      box(side * 7.65, 2.7, z, 0.3, 5.4, 1.56, metal);
      box(side * 7.46, 2.8, z, 0.12, 4.4, 0.052, teal);
      box(side * 4, 5.36, z, 6.8, 0.05, 0.12, light);
    }
    for (const z of [21, 26, 31, 36, 39]) {
      box(side * 0.46, 0.108, z, 1.18, 0.018, 0.12, teal, side * 0.62);
    }
  }
  box(0, 4, 35, 7.85, 0.09, 0.21, teal);
}
