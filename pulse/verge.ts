import * as T from "three";
import { paint } from "../model.ts";
import type { Place } from "./frontage.ts";
function crown(rand: () => number, willow: boolean) {
  const map = paint(768, 768, (g) => {
    for (let i = 0; i < 64; i++) {
      const a = rand() * 6.283,
        r = Math.sqrt(rand()) * 278;
      const x = 384 + Math.cos(a) * r,
        y = 300 + Math.sin(a) * r * 0.72;
      g.strokeStyle = "#40372b";
      g.lineWidth = 2 + rand() * 6;
      g.beginPath();
      g.moveTo(384, 734);
      g.quadraticCurveTo(384 + Math.cos(a) * r * 0.29, 400, x, y);
      g.stroke();
      const light = 12 + rand() * 15 + (510 - y) * 0.049;
      for (let j = 0; j < 24; j++) {
        const b = rand() * 6.283,
          xx = x + Math.cos(b) * rand() * 103,
          yy = y + Math.sin(b) * rand() * 96;
        const drop = willow ? 80 + rand() * 235 : rand() * 64;
        g.lineWidth = 1;
        g.strokeStyle = "#3837229e";
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(xx, yy, xx + 13, yy + drop);
        g.stroke();
        g.fillStyle =
          "hsl(" +
          (willow ? 68 + rand() * 16 : 87 + rand() * 30) +
          " 34% " +
          (light + rand() * 9) +
          "%)";
        for (let k = 0; k < 29; k++) {
          const f = rand();
          g.beginPath();
          g.ellipse(
            xx + 13 * f + (rand() - 0.5) * (willow ? 21 : 54),
            yy + f * drop + rand() * 27,
            willow ? 2 : 4,
            4 + rand() * 5,
            willow ? rand() * 0.6 : rand() * 3,
            0,
            7,
          );
          g.fill();
        }
      }
    }
  });
  return new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    alphaTest: 0.42,
  });
}
export function verge(box: Place, rand: () => number) {
  const leaf = [crown(rand, false), crown(rand, false), crown(rand, true)];
  // Bow each cluster so it retains volume at grazing angles.
  const plane = new T.PlaneGeometry(1, 1, 12, 5);
  const position = plane.attributes.position;
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i),
      y = position.getY(i);
    position.setZ(
      i,
      0.14 - 0.58 * x * x - 0.25 * y * y + 0.018 * Math.sin(17 * x + 6 * y),
    );
  }
  plane.computeVertexNormals();
  const bark = paint(128, 512, (g) => {
    g.fillStyle = "#4a3930";
    g.fillRect(0, 0, 128, 512);
    for (let j = 0; j < 980; j++) {
      g.fillStyle = ["#a4876755", "#271e1d66", "#75605277"][j % 3];
      g.fillRect(rand() * 128, rand() * 512, 1 + rand() * 5, 5 + rand() * 58);
    }
  });
  const bed = new T.MeshLambertMaterial({
    side: T.DoubleSide,
    alphaTest: 0.44,
    map: paint(1024, 192, (g) => {
      for (let j = 0; j < 4200; j++) {
        const x = rand() * 1024,
          y = 192 - rand() * 126;
        g.strokeStyle = ["#9bad39", "#415622", "#647b2c", "#a2ac60", "#708139"][
          j % 5
        ];
        g.lineWidth = 1 + rand() * 3;
        g.beginPath();
        g.moveTo(x, 192);
        g.quadraticCurveTo(x, y, x + rand() * 56 - 28, y - rand() * 28);
        g.stroke();
        if (j % 90 === 0) {
          g.fillStyle = "#f49334";
          g.beginPath();
          g.ellipse(x, y - 15, 5, 8, rand() * 3, 0, 7);
          g.fill();
        }
      }
    }),
  });
  const strip = new T.PlaneGeometry();
  const trunk = new T.CylinderGeometry(0.65, 1, 1, 9);
  const branch = new T.CylinderGeometry(0.35, 1, 1, 7).rotateZ(0.56);
  const hedge = new T.IcosahedronGeometry(1, 0);
  const rim = new T.TorusGeometry(0.31, 0.046, 5, 16);
  const shrubs = paint(256, 256, (g) => {
    g.fillStyle = "#273c20";
    g.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 6000; i++) {
      g.fillStyle = ["#405423", "#67832f", "#557227", "#3a682e", "#97a63b"][
        i % 5
      ];
      g.fillRect(rand() * 256, rand() * 256, 2 + rand() * 4, 3);
    }
  });
  const longHedge = shrubs.clone();
  longHedge.wrapS = T.RepeatWrapping;
  longHedge.repeat.x = 8;
  for (const side of [-1, 1]) {
    for (let i = -14; i <= 20; i++) {
      const x = i * 7.6 + rand() * 1.4,
        z = side * (21 + rand());
      if (side === 1 && (Math.abs(x + 27) < 3 || Math.abs(x) < 4)) continue;
      const h = 6 + rand() * 3,
        w = 6.3 + rand() * 3.7;
      box(x, 2.42, z, 0.25, 4.84, 0.25, bark, 0, trunk);
      box(x, 0.55, z, 0.26, 1.1, 0.26, 0xdddcd2, 0, trunk);
      for (let k = 0; k < 3; k++) {
        const a = k * 2.094 + rand() * 1.1;
        box(
          x - 0.67 * Math.cos(a),
          3.63,
          z - 0.67 * Math.sin(a),
          0.14,
          3,
          0.14,
          bark,
          a,
          branch,
        );
        box(
          x + Math.cos(a) * 1.12,
          h * 0.46 + 3.05 + rand() * 1.22,
          z + Math.sin(a) * 1.12,
          w,
          h,
          w,
          leaf[side < 0 && i % 3 !== 0 ? 2 : (k + i + 30) % 2],
          a,
          plane,
        );
      }
      if (Math.abs(x) < 70) {
        for (let k = 0; k < 4; k++) {
          const u = x + 1.6 + k * 0.86,
            v = side * (20.2 + rand() * 0.45);
          if (side === 1 && Math.abs(u) < 4.6) continue;
          const col = [0xfecc20, 0x126e98, 0x2a3540, 0x627373][k];
          const a = 1 + rand() * 0.36;
          for (const f of [-1, 1])
            box(
              u + f * 0.54 * Math.cos(a),
              0.34,
              v + f * 0.54 * Math.sin(a),
              1,
              1,
              1,
              0x242927,
              a,
              rim,
            );
          box(u, 0.49, v, 0.93, 0.16, 0.25, col, a);
          box(u - 0.16, 0.75, v - 0.35, 0.44, 0.38, 0.36, col, a);
          box(u - 0.16, 0.95, v - 0.35, 0.55, 0.095, 0.38, 0x222736, a);
          box(u + 0.21, 0.84, v + 0.46, 0.075, 0.75, 0.075, 0x292d31);
          box(u + 0.21, 1.2, v + 0.46, 0.075, 0.07, 0.65, 0x2d3136, a);
        }
      }
    }
    for (let x = -90; x < 156; x += 6) {
      if ((side === 1 && Math.abs(x) < 8) || Math.abs(x + 27) < 2) continue;
      for (const offset of [18.13, 28.2]) {
        const z = offset * side;
        box(x, 0.16, z, 5.99, 0.32, 1.12, 0xb2aca2);
        box(x, 0.51, z, 5.85, 0.53, 0.98, longHedge);
        if (Math.abs(x) < 62) {
          box(x, 0.66, z - side * 0.52, 5.94, 0.8, 1, bed, 0, strip);
          box(x, 0.84, z, 5.94, 0.56, 1, bed, 0, strip);
        }
        for (let j = 0; j < 9; j++)
          box(
            x - 2.68 + j * 0.66,
            0.7,
            z,
            0.54,
            0.17 + rand() * 0.18,
            0.53,
            shrubs,
            rand(),
            hedge,
          );
      }
    }
  }
}
