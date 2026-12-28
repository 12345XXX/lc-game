import * as T from "three";
import { paint, label } from "./model.ts";

// Local axes along and outward from the OSM northeast wall of CapitaMall.
// The film shows the approach in increasing t (14:18–16:10).
export function southFront(wall, w, gray, metal) {
  const c = 62.7;
  const dark = 0x24313b;
  const entrance = paint(1024, 160, (g) => {
    g.fillStyle = "#133b5a";
    g.fillRect(0, 0, 1024, 160);
    g.fillStyle = "#fff";
    g.font = "bold 74px sans-serif";
    g.fillText("地铁太阳宫站", 36, 87);
    g.font = "31px Arial";
    g.fillText("Taiyanggong Zhan", 39, 134);
    for (const [i, text] of ["10", "17", "C"].entries()) {
      g.fillStyle = ["#168bbd", "#12a09f", "#f9f9ef"][i];
      g.fillRect(558 + 154 * i, 0, 154, 160);
      g.fillStyle = i === 2 ? "#1a3352" : "white";
      g.font = "bold 88px Arial";
      g.fillText(text, 584 + 154 * i, 111);
    }
  });
  const ads = [
    ["SEPHORA", "#f8eee0", "#282224"],
    ["海底捞", "#af2724", "#fff"],
    ["凯德MALL", "#22493d", "#fff"],
    ["10　17", "#1a80ad", "#fff"],
    ["太阳宫", "#ece6d1", "#512326"],
  ];
  for (let i = 0; i < ads.length; i++) {
    const [text, bg, fg] = ads[i];
    wall(48 + 11 * i, 1.31, 11.8, 9.3, 5.15, 0.32, label(text, bg, fg));
  }
  for (let i = 0; i < w; i += 2.1) wall(i, 0.53, 3, 0.095, 6, 0.21, dark);
  // Projecting glazed corridor, portal, signs, risers and railings.
  wall(c - 13, 8.1, 2.14, 35, 4.36, 16, 0x525a61);
  for (let i = 0; i < 15; i++) {
    const t = c - 29.5 + 1.72 * i;
    wall(t, 16.23, 2.03, 1.72, 4.1, 0.15, gray);
    wall(t - 0.86, 16.37, 2.05, 0.095, 4.15, 0.12, dark);
  }
  wall(c - 17.45, 16.37, 2.82, 25.9, 0.09, 0.14, dark);
  wall(c - 13, 8.34, 4.32, 35.3, 0.23, 16.56, 0x565b5c);
  wall(c, 16.32, 2.2, 8.35, 4.46, 0.76, 0x72777b);
  wall(c, 16.76, 1.98, 5.9, 3.47, 0.22, 0x101f25);
  const interior = paint(512, 320, (g, w, h) => {
    g.fillStyle = "#101d21";
    g.fillRect(0, 0, w, h);
    for (let j = 0; j < 6; j++) {
      g.fillStyle = "#b6b7a7";
      g.fillRect(90 + j * 68, 22, 31, 5);
      g.fillStyle = "#6d807d";
      g.fillRect(338 + j * 27, 63, 23, 202);
      g.fillStyle = "#213236";
      g.fillRect(338 + j * 27, 129, 23, 6);
    }
    g.fillStyle = "#d85438";
    g.fillRect(32, 78, 62, 6);
    g.fillStyle = "#646260";
    g.fillRect(0, 278, w, 42);
  });
  wall(c, 16.91, 1.96, 4.26, 2.87, 0.1, interior);
  for (let i = 0; i < 14; i++)
    wall(c - 2 + i * 0.073, 17.08, 1.18, 0.035, 1.31, 0.043, metal);
  wall(c - 1.53, 17.08, 1.84, 1.05, 0.069, 0.056, metal);
  const notices = paint(128, 256, (g) => {
    g.fillStyle = "#e9e8e2";
    g.fillRect(0, 0, 128, 256);
    g.fillStyle = "#1a3f60";
    g.fillRect(0, 0, 128, 48);
    g.fillStyle = "#192331";
    g.font = "bold 72px Arial";
    g.fillText("C", 37, 123);
    g.fillStyle = "#5ea799";
    g.fillRect(8, 142, 110, 100);
    g.fillStyle = "#fff";
    g.fillRect(32, 142, 12, 100);
    g.fillRect(8, 184, 110, 9);
  });
  for (const a of [-1, 1]) {
    wall(c + a * 2.21, 17, 2.06, 0.22, 3.27, 0.32, metal);
    wall(c + a * 3.39, 16.79, 2.18, 0.98, 1.76, 0.11, notices);
    wall(c + a * 1.85, 16.13, 4.91, 0.22, 1.4, 0.22, 0x97262c);
    wall(c + a * 3.14, 18, 1.29, 0.055, 0.06, 2.55, metal);
    for (const l of [17.41, 18.96])
      wall(c + a * 3.14, l, 0.63, 0.06, 1.31, 0.06, metal);
  }
  for (let j = 0; j < 4; j++)
    wall(
      c,
      17.04 + j * 0.43,
      0.22 - j * 0.08,
      6.04,
      0.64 - j * 0.16,
      0.47,
      0x777977,
    );
  wall(c, 17.08, 3.61, 5.08, 0.59, 0.28, label("太阳宫站　 10  17", "#173650"));
  wall(c, 16.15, 5.52, 6.92, 1.11, 0.46, entrance);
  // Ventilation grille beyond the entrance (16:10).
  wall(83, 4.8, 4.73, 11, 9.6, 9.5, 0x444747);
  for (let j = 0; j < 64; j++)
    wall(83, 9.6, 0.09 + j * 0.145, 10.95, 0.058, 0.16, 0x191e20);
  const wheel = new T.TorusGeometry(0.304, 0.04, 6, 18);
  for (let i = 0; i < 32; i++) {
    const t = 13 + i * 2.95;
    if (Math.abs(t - c) < 4) continue;
    const l = 25.4 + 0.5 * Math.sin(i * 2.3);
    const color = [0xe0a72c, 0x385b67, 0x2f343b, 0x149d9b, 0x21222b][i % 5];
    for (const s of [-1, 1])
      wall(t + s * 0.57, l, 0.27, 1, 1, 1, 0x222327, wheel);
    wall(t, l, 0.41, 1.16, 0.17, 0.28, color);
    wall(t - 0.52, l, 0.74, 0.075, 0.84, 0.075, dark);
    wall(t - 0.52, l, 1.12, 0.074, 0.064, 0.59, dark);
    wall(t + 0.32, l, 0.68, 0.62, 0.22, 0.37, dark);
    wall(t + 0.57, l, 0.94, 0.42, 0.36, 0.44, color);
  }
  const hedge = new T.DodecahedronGeometry(0.74, 1);
  for (let i = 0; i < 19; i++) {
    const t = 9 + i * 4.2;
    if (i === 12 || i === 13) continue;
    wall(t, 29, 0.37, 4, 0.87, 1.1, 0x77523e);
    for (let j = 0; j < 4; j++)
      wall(
        t - 1.5 + j,
        29,
        0.95,
        0.98,
        0.56 + 0.15 * Math.sin(t + j),
        1.2,
        0x456540,
        hedge,
      );
  }
}

// 14:49 / 16:37. Massing only, distances and rooflines are estimates.
export function southSkyline(road) {
  const facade = paint(512, 1024, (g, w, h) => {
    g.fillStyle = "#d7d0bb";
    g.fillRect(0, 0, w, h);
    for (let col = 0; col < 8; col++)
      for (let row = 0; row < 22; row++) {
        const x = col * 64,
          y = row * 46 + 10;
        g.fillStyle = col % 4 === 0 ? "#cfa886" : "#ebe8df";
        g.fillRect(x, y, 63, 45);
        g.fillStyle = (row + col * 11) % 5 ? "#537680" : "#94aaa6";
        g.fillRect(x + 6, y + 4, 52, 34);
        g.fillStyle = "#c4d2ca";
        g.fillRect(x + 27, y + 3, 2, 35);
        g.fillRect(x + 5, y + 17, 52, 2);
        g.fillStyle = "#383f4b";
        g.fillRect(x + 6, y + 38, 52, 3);
      }
  });
  for (const [i, d] of [486, 530, 591, 641, 689, 737].entries()) {
    const h = [76, 72, 81, 77, 74, 71][i],
      l = -62 - (i % 2) * 14;
    road(d, l, h / 2, 34, h, 22, facade);
    for (const side of [-1, 1]) {
      road(d + side * 14, l + 10, h / 2, 4, h, 4, i > 1 ? 0x994b36 : 0xd3b78e);
      road(d + side * 12, l + 9, h + 1.7, 0.62, 4, 0.62, 0xd6c6ab);
    }
    road(d, l + 9, h + 3.7, 25, 0.7, 0.7, 0xd6c6ab);
    road(d, l + 11, h / 2, 9, h, 3.8, facade);
    for (let j = 0; j < 7; j++)
      road(d - 16 + j * 5, -31, 1.24, 5, 3.1, 5, 0x425136);
  }
}
