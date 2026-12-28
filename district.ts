import { southFront, southSkyline } from "./south.ts";
import * as T from "three";
import { paint, label } from "./model.ts";
import { L, point } from "./race.ts";

// OSM POIs, projected onto the nearest exterior bay for visibility in the race.
// These positions are not a survey of shop entrances.
const shops: [string, number, number, string][] = [
  ["优衣库 UNIQLO", -384, 560, "#ba1b26"],
  ["好利来", -248, 425, "#708782"],
  ["中国建设银行", -238, 434, "#154788"],
  ["瑞幸咖啡", -228, 444, "#143b87"],
];
export function district(obj, road, sign) {
  let seed = 971;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Generate an uninterrupted reflection across the facade rather than tiling windows.
  function glazing(tower: boolean) {
    return paint(1536, 1024, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, tower ? "#193250" : "#364c63");
      grad.addColorStop(0.7, tower ? "#628cb7" : "#8babbc");
      grad.addColorStop(1, "#14222b");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      for (let i = 0; i < 16; i++) {
        const x = rand() * w,
          y = (0.49 + rand() * 0.42) * h,
          b = 80 + rand() * 260;
        g.fillStyle = ["#2026339e", "#544c4966", "#20344793"][i % 3];
        g.fillRect(x, y, b, h);
        for (let j = x + 5; j < x + b - 10; j += 17)
          for (let k = y + 9; k < h; k += 23) {
            g.fillStyle = rand() > 0.23 ? "#0f15273a" : "#f5e4c242";
            g.fillRect(j, k, 11, 16);
          }
      }
      for (let i = 0; i < 2200; i++) {
        g.fillStyle = rand() < 0.5 ? "#12292747" : "#29372c54";
        g.beginPath();
        g.arc(rand() * w, h - 120 * rand(), rand() * 19, 0, 7);
        g.fill();
      }
      for (let x = 0; x < w; x += 32)
        for (let y = 0; y < h; y += 32) {
          g.fillStyle = rand() < 0.5 ? "#09152918" : "#b7daf911";
          g.fillRect(x, y, 31, 31);
          g.strokeStyle = "#0614237a";
          g.strokeRect(x, y, 32, 32);
        }
      if (tower)
        for (let i = -4; i < 12; i++)
          for (let j of [-1, 1]) {
            g.beginPath();
            g.moveTo(192 * i, 0);
            g.lineTo(192 * i + j * 576, h);
            g.strokeStyle = "#101d31";
            g.lineWidth = 8;
            g.stroke();
            g.strokeStyle = "#a3bdd2";
            g.lineWidth = 2;
            g.stroke();
            for (let y = 0; y < h; y += 1024 / 6) {
              g.fillStyle = "#d6e6fa";
              g.fillRect(192 * i + (j * y * 576) / h - 4, y - 4, 8, 8);
            }
          }
    });
  }
  const blue = glazing(true),
    gray = glazing(false);
  const retail = paint(1024, 256, (g, w, h) => {
    g.fillStyle = "#16222a";
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 128) {
      const a = g.createLinearGradient(0, 0, 0, h);
      a.addColorStop(0, "#101f28");
      a.addColorStop(0.47, rand() > 0.55 ? "#af8962" : "#5d6663");
      a.addColorStop(1, "#262e30");
      g.fillStyle = a;
      g.fillRect(x + 4, 2, 121, 250);
      for (let y = 90; y < 205; y += 29) {
        g.fillStyle = "#221c1e";
        g.fillRect(x + 7, y, 113, 4);
        for (let i = 12; i < 110; i += 10) {
          g.fillStyle = ["#c0a678", "#cec3ad", "#983f2e", "#2c3842"][
            Math.floor(rand() * 4)
          ];
          g.fillRect(x + i, y - 18, 8, 16);
        }
      }
      g.fillStyle = "#fff4ca";
      g.fillRect(x + 21, 49, 83, 3);
      g.fillStyle = "#6895a844";
      g.fillRect(x + 4, 4, 121, 246);
      g.fillStyle = "#131e24";
      g.fillRect(x + 4, 71, 121, 5);
    }
  });
  const poster = paint(768, 480, (g, w, h) => {
    g.fillStyle = "#aa2126";
    g.fillRect(0, 0, w, h);
    g.textAlign = "center";
    g.fillStyle = "#fff6dc";
    g.font = "900 188px sans-serif";
    g.fillText("湘 菜", w / 2, 219);
    g.font = "bold 68px sans-serif";
    g.fillText("湖南小炒", w / 2, 330);
    g.fillStyle = "#f8f8ef";
    g.fillRect(318, 361, 132, 104);
    g.fillStyle = "#af2425";
    g.fillText("4F", 384, 440);
  });
  const title = label("凯德MALL", "#f1f3f1", "#123c6a");
  const paving = paint(512, 512, (g) => {
    g.fillStyle = "#999996";
    g.fillRect(0, 0, 512, 512);
    for (let j = 0; j < 16; j++)
      for (let i = 0; i < 8; i++) {
        const c = 175 + Math.floor(rand() * 13);
        g.fillStyle = "rgb(" + c + "," + (c - 3) + "," + (c - 9) + ")";
        g.fillRect(64 * i, 32 * j, 63, 31);
      }
  });
  southSkyline(road);
  const metal = 0x9aa6ac;
  function frontage(name, pts, height) {
    const tower = name === "冠捷大厦",
      mall = name === "凯德MALL";
    for (let j = 1; j < pts.length; j++) {
      const [x, z] = pts[j - 1],
        [u, v] = pts[j],
        w = Math.hypot(u - x, v - z),
        a = Math.atan2(v - z, u - x);
      const side = tower ? 1 : -1;
      function wall(t, l, y, width, h, b, c, geo?: T.BufferGeometry) {
        obj(
          x + t * Math.cos(a) - side * l * Math.sin(a),
          y,
          z + t * Math.sin(a) + side * l * Math.cos(a),
          width,
          h,
          b,
          c,
          a,
          geo,
        );
      }
      const mid = w / 2;
      wall(mid, 0, height / 2, w, height, 0.3, tower ? blue : gray);
      wall(mid, 0.35, height, 0.37 + w, 0.48, 0.78, 0x4d5d67);
      if (tower) {
        if (j !== 1) continue;
        for (let i = 0; i < w; i += 1.7)
          wall(i, 0.23, 3.3, 0.07, 6.6, 0.14, 0x202937);
        wall(mid, 1, 2.21, 10, 4.42, 1.7, 0x797e7e);
        for (const k of [-1, 1]) {
          wall(mid + k * 3.55, 1.89, 1.93, 2.5, 3.82, 0.1, 0x253439);
          wall(mid + k * 3.55, 2, 1.93, 0.065, 3.82, 0.12, metal);
        }
        for (let i = -5; i <= 5; i++) {
          const phi = a + i * 0.256;
          obj(
            x + mid * Math.cos(a) - Math.sin(a) * 1.5 - 2.21 * Math.sin(phi),
            1.95,
            z + mid * Math.sin(a) + Math.cos(a) * 1.5 + 2.21 * Math.cos(phi),
            0.57,
            3.9,
            0.11,
            0x253844,
            phi,
          );
          obj(
            x + mid * Math.cos(a) - Math.sin(a) * 1.5 - 2.3 * Math.sin(phi),
            2.07,
            z + mid * Math.sin(a) + Math.cos(a) * 1.5 + 2.3 * Math.cos(phi),
            0.047,
            4.14,
            0.08,
            metal,
            phi,
          );
        }
        wall(mid, 2.55, 4.3, 5, 0.92, 2.65, 0x54575a);
        wall(mid, 3.9, 4.3, 4, 0.83, 0.07, label("冠 捷 大 厦", "#53585e"));
        continue;
      }
      if (name === "太阳宫广场") {
        wall(mid, 0.51, 11, w, 12, 0.74, gray);
        for (let f = 1; f < w; f += 1.34)
          wall(f, 0.94, 11, 0.16, 12, 0.21, 0x9ba7ab);
        if (j === 3)
          wall(
            mid,
            1.19,
            11,
            7.5,
            7,
            0.28,
            label("BOSS 直聘", "#ecb721", "#141618"),
          );
      }
      const corner = mall && j === 1;
      const ground = corner ? 9 : 6;
      if (mall && j === 2) {
        for (let b = 0.4; b < w; b += 1.25)
          wall(b, 0.53, 16.5, 0.24, 21, 0.97, metal);
        southFront(wall, w, gray, metal);
        continue;
      }
      for (let t = 0; t < w; t += 16) {
        const len = Math.min(w - t, 16);
        wall(t + len / 2, 0.28, ground / 2, len, ground, 0.22, retail);
      }
      wall(mid, 0.83, ground, w, 0.43, 1.75, 0x253544);
      if (mall) {
        for (let b = 0.38; b < w; b += corner ? 1.6 : 1.16)
          wall(
            b,
            0.54,
            (height + ground) / 2,
            corner ? 0.125 : 0.31,
            height - ground,
            0.95,
            metal,
          );
        if (corner) {
          wall(mid, 1.2, 16.2, 19, 12.1, 0.34, poster);
          for (const f of [-1, 1])
            wall(mid + f * 10.7, 1.61, 4.55, 2.79, 9.1, 2.78, 0xccc2af);
          wall(mid, 1.85, 8.81, 25, 0.46, 2.5, 0x18212a);
          wall(mid, 1.08, 6.29, 18.2, 4.79, 0.38, gray);
          for (let i = 0; i < 10; i++) {
            const x = mid - 8.1 + 1.8 * i;
            wall(x, 1.19, 1.79, 1.79, 3.58, 0.3, 0x1c2e35);
            wall(x, 1.38, 1.69, 1.68, 3.25, 0.11, gray);
            wall(x, 1.49, 1.4, 1.78, 0.11, 0.1, 0xab2721);
            wall(x + 0.67, 1.53, 1.56, 0.061, 0.97, 0.1, metal);
          }
          wall(mid, 1.56, 4.15, 18.5, 0.48, 1, 0x253644);
          wall(mid, 2.13, 6.15, 9, 1.63, 0.32, title);
        } else if (w > 90) {
          wall(mid, 1.23, height - 3, 20, 3.6, 0.4, title);
          for (let b = 16; b < w - 8; b += 34) {
            wall(b, 1.3, 14, 15, 9, 0.47, gray);
            wall(b, 1.53, 9.8, 15, 0.3, 0.46, metal);
          }
        }
      }
      if ((mall && j === 9) || (!mall && j === 3)) {
        for (const [text, px, pz, bg] of shops) {
          let t = (px - x) * Math.cos(a) + (pz - z) * Math.sin(a);
          const dist = Math.abs(
            (pz - z) * Math.cos(a) - (px - x) * Math.sin(a),
          );
          if (t < 3 || t > w - 3 || dist > 25) continue;

          const width = Math.min(mall ? 10 : 8, 2 * t, 2 * (w - t));
          const tone = 0x343637;
          wall(t, 0.58, 1.78, width, 3.58, 0.42, tone);
          for (const f of [-1, 1]) {
            wall(
              t + f * width * 0.32,
              0.82,
              1.7,
              width * 0.28,
              3.33,
              0.14,
              retail,
            );
            wall(t + f * 0.72, 0.88, 1.64, 1.35, 3.17, 0.18, 0x324349);
            wall(t + f * 0.12, 1, 1.46, 0.052, 0.73, 0.07, metal);
            wall(
              t + f * width * 0.29,
              0.97,
              2.94,
              width * 0.29,
              0.059,
              0.1,
              0xffdc89,
            );
          }
          if (text.includes("UNIQLO")) {
            wall(t, 1.75, 13, 8.4, 8.4, 0.56, 0xc11c24);
            wall(t, 2.08, 14.7, 7, 3.32, 0.11, label("U N I", "#c11c24"));
            wall(t, 2.08, 11.4, 7, 3.32, 0.11, label("Q L O", "#c11c24"));
          }
          wall(t, 0.7, 4.71, width, 1.79, 0.52, label(text, bg));
          for (const f of [-1, 1])
            wall(t + f * width * 0.49, 0.52, 2, 0.16, 4, 0.45, metal);
          wall(t, 0.86, 3.59, width, 0.17, 1.44, 0x47505a);
        }
      }
    }
  }
  // Paving, parallel service lanes, sidewalk and the recessed mall plaza.
  for (const [x, z, w, b, a] of [
    [-453, 600, 342, 74, -0.899],
    [-276, 493, 221, 83, 0.77],
    [-326, 466, 68, 71, 0.02],
    [-248, 426, 125, 55, 0.77],
  ]) {
    obj(x, -0.143, z, w, 0.12, b, 0xb9b6ad, a);
    const tile = paving.clone();
    tile.wrapS = tile.wrapT = T.RepeatWrapping;
    tile.repeat.set(w / 13, b / 13);
    tile.needsUpdate = true;
    obj(x, -0.083, z, w, 0.012, b, tile, a);
  }
  for (const side of [-1, 1]) {
    road(169, side * 15.4, -0.043, 316, 0.04, 7.4, 0x606465);
    road(169, side * 19.35, 0.038, 316, 0.18, 0.28, 0xc6c5be);
    for (let i = 15; i < 324; i += 6)
      road(i, side * 15.4, -0.012, 2.8, 0.015, 0.11, 0xd9dbcf);
  }
  for (const [x, z, ref] of [
    [-365, 421, "D"],
    [-267, 381, "B"],
    [-320, 365, "A"],
  ] as const) {
    const a = 0.765;
    obj(x, 1.5, z, 11, 3, 5.3, 0x435663, a);
    obj(x, 3.17, z, 11.6, 0.36, 5.9, 0x9aa9af, a);
    for (const s of [-1, 1])
      obj(
        x - s * 1.96,
        2.62,
        z + s * 2.03,
        10.8,
        0.86,
        0.2,
        label("太阳宫  " + ref + "  Taiyanggong", "#114975"),
        a,
      );
    for (let i = -5; i <= 5; i++)
      obj(x + i * 0.72, 1.19, z + i * 0.69, 0.115, 2.38, 5.52, metal, a);
  }
  // Pylon and lanterns visible in the street-level tower reference.
  road(33, 24, 3.52, 1, 7.04, 1.66, 0x292929);
  const p = point(32.47, 24);
  const t = paint(160, 768, (g) => {
    g.fillStyle = "#26262a";
    g.fillRect(0, 0, 160, 768);
    g.fillStyle = "white";
    g.textAlign = "center";
    g.font = "94px serif";
    [..."冠捷大厦"].forEach((v, i) => g.fillText(v, 80, 135 + 143 * i));
  });
  obj(p.x, 3.5, p.z, 0.1, 6.91, 1.61, t, p.angle);
  const sphere = new T.SphereGeometry(1, 10, 7);
  for (const d of [28, 84, 140, 196, 252]) {
    for (let i = 0; i < 3; i++)
      for (const f of [-1, 1]) {
        road(
          d + f * 0.62,
          12,
          4.93 - i * 0.76,
          0.49,
          0.31,
          0.42,
          0xb72c1d,
          sphere,
        );
        road(d + f * 0.62, 12, 4.56 - i * 0.76, 0.09, 0.17, 0.09, 0xd59e3a);
        road(d, 12, 5.26 - i * 0.76, 1.41, 0.06, 0.08, 0x3f4143);
      }
  }
  return frontage;
}

export function streets(obj, road) {
  const tire = new T.CylinderGeometry(1, 1, 1, 14).rotateX(Math.PI / 2);
  for (const [i, d] of [
    19, 26, 39, 48, 56, 66, 104, 111, 121, 133, 181, 199, 254, 263, 271,
  ].entries()) {
    const l = i % 3 === 0 ? -17.8 : 17.8;
    const c = [0xe7e5e0, 0x242d38, 0x595959, 0xdddede, 0x344351][i % 5];
    road(d, l, 0.5, 4.68, 0.72, 1.84, c);
    road(d - 0.18, l, 1.06, 2.95, 0.63, 1.69, 0x263745);
    road(d - 0.18, l, 1.41, 2.76, 0.1, 1.71, c);
    road(d - 0.34, l, 1.12, 0.1, 0.53, 1.72, c);
    for (const f of [-1, 1]) {
      road(d - 2.34, l + 0.61 * f, 0.61, 0.06, 0.18, 0.49, 0xb13120);
      road(d - 2.34, l, 0.4, 0.08, 0.13, 0.44, 0x214e9c);
      road(d + 2.34, l + 0.61 * f, 0.56, 0.07, 0.18, 0.51, 0xfef4dd);
      road(d + 0.9, l + f * 0.97, 0.97, 0.27, 0.12, 0.19, c);
      for (const v of [-1, 1]) {
        road(
          d + 1.46 * v,
          l + 0.9 * f,
          0.313,
          0.34,
          0.34,
          0.18,
          0x13191f,
          tire,
        );
        road(d + 1.46 * v, l + 1 * f, 0.313, 0.19, 0.19, 0.035, 0x838991, tire);
        road(d - 0.18 + 1.46 * v, l + 0.81 * f, 1.08, 0.1, 0.62, 0.12, c);
      }
    }
  }
  for (const [x, z, a] of [
    [-412, 507, -0.899],
    [-249, 326, -0.899],
    [-279, 477, 0.767],
  ]) {
    function stop(t, y, w, h, b, c) {
      obj(x + t * Math.cos(a), y, z + t * Math.sin(a), w, h, b, c, a);
    }
    stop(0, 3.32, 12, 0.19, 2.6, 0x475561);
    for (const i of [-5, -2, 2, 5]) stop(i, 1.59, 0.15, 3.2, 0.17, 0x434d52);
    stop(
      0,
      2.9,
      10,
      0.67,
      0.3,
      label("地铁太阳宫站    Taiyanggong", "#136854"),
    );
    stop(
      0,
      1.48,
      9,
      1.93,
      0.16,
      label("北京公交    BEIJING BUS", "#e0e3db", "#2a536c"),
    );
  }
  // Leaf clusters on crossing planes provide fine silhouettes and cast dappled shadows.
  let seed = 83225;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const crown = paint(512, 512, (g) => {
    for (let k = 0; k < 115; k++) {
      const r = Math.sqrt(random()) * 192,
        angle = random() * 6.28,
        x = 256 + Math.cos(angle) * r,
        y = 240 + Math.sin(angle) * r;
      for (let j = 0; j < 115; j++) {
        const a = random() * 6.28,
          l = random() * 50;
        g.fillStyle =
          "hsl(" +
          (72 + random() * 33) +
          ",38%," +
          (14 + random() * 18 + (512 - y) / 32) +
          "%)";
        g.beginPath();
        g.ellipse(
          x + Math.cos(a) * l,
          y + Math.sin(a) * l,
          3 + random() * 6,
          2 + random() * 3,
          a,
          0,
          7,
        );
        g.fill();
      }
    }
  });
  const plane = new T.PlaneGeometry();
  const bark = new T.CylinderGeometry(0.65, 1, 1, 8);
  for (let i = 0; i < L / 9.85; i++)
    for (const side of [-1, 1]) {
      const d = i * 9.85;
      if (side === 1 && d > 450 && d < 505) continue;
      if (
        [0, 159, 335, 370, 421, 745, 810, 1372].some(
          (v) => Math.abs(v - d) < 14,
        )
      )
        continue;
      if (
        side === 1 &&
        d < 490 &&
        (i % 2 === 0 || d < 38 || Math.abs(d - 225) < 13)
      )
        continue;
      const l = side * (d < 325 ? 20.4 : 15.4),
        h = 5 + random() * 3.8;
      road(d, l, h * 0.42, 0.27, h * 0.87, 0.27, 0x52483b, bark);
      road(d, l, 0.83, 0.275, 1.64, 0.275, 0xb8b7a7, bark);
      for (let j = 0; j < 3; j++) {
        const p = point(d, l);
        obj(
          p.x,
          h,
          p.z,
          h * 1.13,
          h * 1.16,
          1,
          crown,
          p.angle + 1.047 * j,
          plane,
        );
      }
    }
}
