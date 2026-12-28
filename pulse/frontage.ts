import * as T from "three";
import { paint, label } from "../model.ts";
export type Place = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: number | T.Texture | T.Material,
  a?: number,
  geo?: T.BufferGeometry,
) => void;
export function residential(box: Place, rand: () => number) {
  const brick = 0x995441,
    trim = 0x452d2b,
    frame = 0x252939;
  const bays = paint(1024, 1024, (g) => {
    g.fillStyle = "#372b2d";
    g.fillRect(0, 0, 1024, 1024);
    for (let x = 0; x < 1024; x += 128)
      for (let y = 0; y < 1024; y += 64) {
        g.fillStyle = rand() > 0.4 ? "#a65f49" : "#965441";
        g.fillRect(x, y, 36, 63);
        g.fillStyle = "#612f27";
        g.fillRect(x + 32, y, 5, 64);
        g.fillStyle = "#242538";
        g.fillRect(x + 38, y, 89, 62);
        for (let i = 0; i < 3; i++) {
          const u = x + 42 + i * 28;
          const grad = g.createLinearGradient(u, y, u, y + 48);
          grad.addColorStop(0, rand() > 0.6 ? "#485168" : "#697a97");
          grad.addColorStop(1, rand() > 0.6 ? "#94abc3" : "#535972");
          g.fillStyle = grad;
          g.fillRect(u, y + 3, 25, 44);
          if (rand() < 0.32) {
            g.fillStyle = "#cebeb296";
            g.fillRect(u, y + 4, rand() * 22, 42);
          }
          g.fillStyle = "#20232d";
          g.fillRect(u, y + 34, 25, 2);
          g.fillStyle = "#58515a";
          g.fillRect(u, y + 50, 25, 9);
        }
        if (rand() < 0.27) {
          g.fillStyle = "#ddd6c5";
          g.fillRect(x + 48, y + 44, 19, 11);
          g.fillStyle = "#797e84";
          g.fillRect(x + 51, y + 46, 8, 7);
        }
      }
  });
  // Staggered terracotta uprights and inset window bays seen from the bridge.
  for (const [x, z, floors] of [
    [-104, -65, 17],
    [-77, -55, 12],
    [-49, -60, 18],
    [-22, -54, 13],
    [5, -56, 16],
    [33, -62, 12],
    [61, -59, 18],
    [90, -66, 14],
    [119, -60, 17],
  ]) {
    const h = floors * 3.12;
    box(x, h / 2 + 5, z, 27, h, 21, bays);
    box(x, h + 5, z, 27.3, 0.46, 21.3, trim);
    box(x, h + 5.8, z, 16, 1.6, 20, brick);
    for (let j = 0; j < 8; j++) {
      const u = x - 13.05 + j * 3.375;
      box(u, h / 2 + 5, z + 10.73, 0.76, h, 0.54, brick);
      if (j === 0 || j === 4)
        box(u + 0.41, h / 2 + 5, z + 10.94, 0.09, h, 0.29, trim);
    }
    for (let f = 2; f < floors; f += 2)
      box(x, 5 + 3.12 * f, z + 10.61, 27.2, 0.15, 0.29, frame);
  }
  const shops = paint(1024, 256, (g) => {
    for (let i = 0; i < 16; i++) {
      const x = i * 64;
      g.fillStyle = "#15232c";
      g.fillRect(x, 0, 64, 256);
      for (let y = 32; y < 222; y += 43) {
        g.fillStyle = "#988675";
        g.fillRect(x, y, 62, 4);
        for (let j = 0; j < 8; j++) {
          g.fillStyle = ["#e5b174", "#966450", "#beb88c", "#7b975c"][
            Math.floor(rand() * 4)
          ];
          const h = 12 + rand() * 20;
          g.fillRect(x + j * 8, y - h, 6, h);
        }
      }
      g.fillStyle = "#1f35459e";
      g.fillRect(x, 0, 64, 256);
      g.fillStyle = "#b1d9e91c";
      g.fillRect(x + 15, 0, 34, 256);
      g.fillStyle = "#ffdf99";
      g.fillRect(x, 8, 57, 4);
    }
  });
  const cafe = paint(1024, 256, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, "#1d2027");
    grad.addColorStop(0.52, "#a96d46");
    grad.addColorStop(1, "#202830");
    g.fillStyle = grad;
    g.fillRect(0, 0, 1024, 256);
    for (let x = 48; x < 1024; x += 130) {
      g.fillStyle = "#292a2f";
      g.fillRect(x, 0, 3, 65);
      g.fillRect(x - 36, 166, 80, 60);
      g.fillStyle = "#f6c082";
      g.fillRect(x - 14, 59, 32, 11);
      g.fillStyle = "#282529";
      g.fillRect(x - 19, 46, 42, 16);
      g.fillStyle = "#b4d4ea23";
      g.fillRect(x + 18, 0, 42, 256);
    }
    g.fillStyle = "#434c52";
    g.fillRect(0, 157, 1024, 12);
  });
  const blinds = paint(512, 256, (g) => {
    for (let y = 0; y < 256; y += 7) {
      g.fillStyle = "#616563";
      g.fillRect(0, y, 512, 7);
      g.fillStyle = "#2a3139";
      g.fillRect(0, y, 512, 2);
    }
  });
  const specials = [
    label("鲜 果", "#de5c21"),
    label("手 作", "#b4834d"),
    label("营业中", "#94222d"),
  ];
  const signs = [
    ["便利超市", "#235a78"],
    ["图文快印", "#a83828"],
    ["社区服务", "#214993"],
    ["咖 啡", "#345e54"],
    ["生活生鲜", "#377748"],
    ["面 馆", "#8f3620"],
  ];
  const banners = signs.map(
    ([name, color]) => new T.MeshBasicMaterial({ map: label(name, color) }),
  );
  box(0, 3.1, -45, 252, 6.2, 20, 0x674843);
  box(0, 5.9, -34.2, 252, 0.3, 2, trim);
  for (let i = -10; i <= 10; i++) {
    const x = i * 12;
    const style = (i + 12) % signs.length;
    box(
      x,
      1.93,
      -34.8,
      11.9,
      3.72,
      0.24,
      style % 2 ? cafe : style === 2 ? blinds : shops,
    );
    box(x, 4.65, -34.4, 11.8, 1.5, 0.75, frame);
    box(x, 4.65, -33.97, 8.4 + style * 0.45, 1.32, 0.12, banners[style]);
    box(x, 3.77, -33.8, 11.86, 0.12, 1.72, 0x535763);
    for (let j = -4; j <= 4; j++)
      box(x + j * 1.46, 1.84, -34.57, 0.085, 3.68, 0.18, frame);
    for (const k of [-1, 1]) {
      box(x + 5.83 * k, 1.92, -34.45, 0.29, 3.84, 1, 0xaf9f90);
      box(x + k * 0.17, 1.4, -34.43, 0.035, 0.84, 0.06, 0xe1d5b2);
    }
    if (style !== 2) {
      box(
        x - 3,
        1.7,
        -34.34,
        2.4,
        1.1,
        0.1,
        specials[style === 4 ? 0 : style === 3 ? 1 : 2],
      );
      box(x, 3.52, -33.4, 9, 0.046, 0.08, 0xffd29b);
      box(x + 4.28, 3.23, -33.54, 0.15, 1.12, 1.5, banners[style]);
    }
    box(x, 2.75, -34.48, 11.6, 0.085, 0.12, frame);
  }
}
