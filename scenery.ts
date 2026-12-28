import * as T from "three";
import { mesh, label, paint } from "./model.ts";
import type { Track } from "./tracks.ts";

const palettes = [
  [],
  [0x469eda, 0xfff4c4, 0x36b8c1, 0x505f6d, 0xff7039, 0xffde88],
  [0xd47b52, 0xffe1ab, 0xe6a461, 0x594749, 0xed5428, 0xae492e],
  [0x161940, 0xcd6ca8, 0x192945, 0x323455, 0x11e7ff, 0xf952bb],
  [0x64abe2, 0xffefda, 0x75ae65, 0x706e70, 0x175898, 0xe39798],
  [0x2262aa, 0xffceae, 0x508976, 0x474d63, 0x23c9ee, 0xe76c4e],
  [0x172241, 0xc67a6f, 0x504858, 0x424051, 0xff6d35, 0xf7bc49],
];
export function scenery(course: Track) {
  const { id, L, point, corners, cut } = course;
  const [zenith, horizon, ground, road, accent, secondary] = palettes[id];
  const scene = new T.Scene();
  const night = id === 3 || id === 6;
  const hex = (v: number) => "#" + v.toString(16).padStart(6, "0");
  scene.background = paint(8, 512, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h * 0.64);
    sky.addColorStop(0, hex(zenith));
    sky.addColorStop(1, hex(horizon));
    g.fillStyle = sky;
    g.fillRect(0, 0, w, h);
  });
  scene.fog = new T.FogExp2(horizon, 0.0029);
  const cube = new T.BoxGeometry(),
    rock = new T.DodecahedronGeometry(),
    tower = new T.CylinderGeometry(1, 1, 1, 24),
    cone = new T.CylinderGeometry(0.24, 1, 1, 24);
  const groups = new Map<
    string,
    { geo: T.BufferGeometry; color: number; matrices: T.Matrix4[] }
  >();
  function part(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    angle = 0,
    geo: T.BufferGeometry = cube,
    roll = 0,
  ) {
    const key = geo.id + "-" + color;
    if (!groups.has(key)) groups.set(key, { geo, color, matrices: [] });
    const o = new T.Object3D();
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(0, -angle, roll, "YXZ");
    o.updateMatrix();
    groups.get(key).matrices.push(o.matrix);
  }
  function at(
    s: number,
    l: number,
    y: number,
    w: number,
    h: number,
    d: number,
    c: number,
    geo = cube as T.BufferGeometry,
    roll = 0,
  ) {
    const p = point(s, l);
    part(p.x, y, p.z, w, h, d, c, p.angle, geo, roll);
  }
  function sign(
    s: number,
    l: number,
    y: number,
    w: number,
    h: number,
    text: string,
    color: number,
  ) {
    const p = point(s, l);
    const m = mesh(
      scene,
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map: label(text, hex(color)) }),
      p.x,
      y,
      p.z,
    );
    m.rotation.y = -Math.PI / 2 - p.angle;
  }
  part(0, -0.55, 170, 1700, 0.5, 1700, ground);
  const steps = Math.ceil(L / 2);
  function strip(
    left: number,
    right: number,
    y: number,
    color: number,
    start = 0,
    end = L,
  ) {
    const pos = [],
      ids = [];
    const count = Math.ceil((end - start) / 1.6);
    for (let i = 0; i <= count; i++) {
      for (const lane of [left, right]) {
        const p = point(start + ((end - start) * i) / count, lane);
        pos.push(p.x, y, p.z);
      }
      const n = i * 2;
      if (i) ids.push(n - 2, n - 1, n, n, n - 1, n + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setIndex(ids);
    geo.computeVertexNormals();
    mesh(
      scene,
      geo,
      new T.MeshStandardMaterial({
        color,
        side: T.DoubleSide,
        emissive: color,
        emissiveIntensity: night ? 0.21 : 0,
      }),
      0,
      0,
      0,
    );
  }
  strip(-11, 11, 0, road);
  for (const side of [-1, 1]) {
    const edge = side * 9.25;
    strip(edge - 0.12, edge + 0.12, 0.02, 0xfffadd);
    for (let j = 0; j < steps; j++) {
      const s = (j * L) / steps;
      at(s, side * 10.55, 0.46, 2.22, 0.93, 0.6, j % 6 < 3 ? accent : 0xfff6dc);
      if (j % 5 === 0) at(s, side * 4.8, 0.016, 3.8, 0.025, 0.13, 0xfffaea);
      if (j % 16 === 0) {
        at(s, side * 11.9, 3.9, 0.2, 7.8, 0.2, 0x26324a);
        at(s, side * 10.8, 7.9, 0.23, 0.24, 2.4, 0x26324a);
        at(s, side * 10, 7.72, 0.57, 0.14, 1.6, 0xffedb9);
      }
    }
  }
  for (let i = 0; i < 20; i++)
    for (let j = 0; j < 3; j++)
      at(j - 1, i - 9.5, 0.027, 1, 0.035, 1, (i + j) % 2 ? 0xffffff : 0x15223b);
  for (const side of [-1, 1]) at(0, side * 10.9, 4, 0.85, 8, 0.85, 0x1c2845);
  at(0, 0, 8, 0.8, 2.75, 22.8, 0x1c2845);
  sign(-0.43, 0, 8, 16, 2.55, course.name + "   /   START", 0x1c2845);
  for (const c of corners)
    for (const d of [-15, 0, 15]) {
      at(c.d + d, -c.dir * 12.6, 1.9, 0.18, 3.8, 0.18, 0x25334c);
      sign(
        c.d + d,
        -c.dir * 12.5,
        2.8,
        3.8,
        1.86,
        c.dir > 0 ? "❯ ❯" : "❮ ❮",
        0xc14421,
      );
    }
  strip(5, 9, 0.035, 0x139c86, cut.d - 42, cut.d + 42);
  at(cut.d - 27, 3.6, 0.78, 0.56, 1.56, 0.56, 0xff502a, cone);
  at(cut.d - 27, 3.6, 0.79, 0.37, 0.23, 0.37, 0xfffdec, tower);
  for (let i = -38; i < 42; i += 10)
    for (const side of [-1, 1]) {
      const p = point(cut.d + i, 7 + side * 0.72);
      part(p.x, 0.055, p.z, 0.29, 0.025, 1.93, 0xcaffce, p.angle + side * 0.54);
    }
  at(cut.d - 63, 12.7, 1.7, 0.18, 3.4, 0.18, 0x25334c);
  sign(cut.d - 63, 12.6, 3.25, 4, 1.7, "内线  ↗", 0x14785a);
  // The first straight frames each landmark on approach.
  if (id === 1) {
    part(114, 0, 60, 16, 1.1, 13, 0xffdeb5, 0, tower);
    part(114, 0.74, 60, 11, 0.55, 9, 0x77ae61, 0, tower);
    for (let i = 0; i < 14; i++) {
      const a = (i * Math.PI) / 7;
      part(
        114 + 15 * Math.cos(a),
        0.65,
        60 + 12 * Math.sin(a),
        2.5,
        1.9,
        2.6,
        0x9d8777,
        a,
        rock,
      );
      part(
        114 + 3.06 * Math.cos(a),
        21,
        60 + 3.06 * Math.sin(a),
        0.23,
        4,
        0.23,
        0x314463,
      );
    }
    for (let j = 0; j < 8; j++)
      part(114, 3 + j * 1.8, 56, 0.74, 1, 0.5, 0x273a4d);
    part(114, 9, 60, 4, 18, 4, 0xfff5d4, 0, tower);
    for (const y of [5, 13]) part(114, y, 60, 4.1, 3, 4.1, 0xe6492c, 0, tower);
    part(114, 19, 60, 5, 0.9, 5, 0x314463, 0, tower);
    part(114, 21, 60, 3, 4, 3, 0xffedb9, 0, tower);
    part(114, 24, 60, 5, 3, 5, 0xe6492c, 0, cone);
    for (let i = 0; i < 14; i++) {
      const x = 40 * i - 250,
        z = i % 2 ? 300 : -75;
      part(x, 0.6, z, 14, 2, 4, 0xfff4e0);
      part(x, 9, z, 0.3, 18, 0.3, 0x453643);
      for (let j = 1; j <= 12; j++)
        part(
          x + j * 0.31,
          18 - j,
          z,
          j * 0.62,
          1.1,
          0.3,
          i % 3 ? 0xffedb9 : accent,
        );
    }
  }
  if (id === 2) {
    for (const side of [-1, 1]) {
      part(100, 16, side * 23, 11, 26, 10, 0xb45239, 0, rock);
      part(100, 34, side * 16, 14, 9, 16, 0xd17a40, 0, rock);
    }
    for (let j = 0; j < 24; j++) {
      const x = -310 + ((50 * j) % 590),
        z = j % 2 ? 400 : -80;
      const h = 38 + 18 * Math.sin(j * 5);
      part(x, h * 0.27, z, 22, h * 0.7, 27, 0xbb5430, 0, cone);
      part(x, h * 0.66, z, 9, h * 0.23, 10, 0xda794a, 0, tower);
      part(x, h * 0.78, z, 10, 2.6, 11, 0x844339, 0, tower);
    }
    part(100, 40, 0, 12, 8, 29, 0xc16134, 0, rock);
  }
  if (id === 3) {
    for (const x of [-220, 80, 285]) {
      part(x, 0.25, -66, 72, 1, 67, 0x27334a);
      for (let col = -3; col <= 3; col++)
        for (let row = 0; row < 3; row++) {
          const height = 1 + ((col * col + row) % 3);
          if (!col) continue;
          for (let h = 0; h < height; h++) {
            const px = x + col * 9,
              pz = -90 + row * 16;
            part(
              px,
              3.15 + h * 5,
              pz,
              8,
              4.8,
              14,
              (col + row + h) % 2 ? 0x37587d : 0x874462,
            );
            for (const side of [-1, 1])
              part(
                px + side * 3.7,
                5.5 + h * 5,
                pz,
                0.13,
                0.19,
                14,
                side > 0 ? accent : secondary,
              );
          }
        }
      for (let h = 0; h < 10; h++) {
        part(
          x - 2.4,
          2.5 + 5 * h,
          -66,
          0.36,
          6,
          0.36,
          accent,
          Math.PI / 2,
          cube,
          h % 2 ? 0.59 : -0.59,
        );
      }
      part(x, 26, -66, 4, 52, 4, secondary);
      part(x, 50, -66, 8, 5, 78, accent);
      part(x, 37, -35, 0.32, 24, 0.32, 0xffedb9);
      part(x, 24, -35, 9, 5, 6, secondary);
    }
    for (let j = 0; j < 6; j++) {
      const s = 50 + j * 13;
      at(s, 0, 8, 0.42, 0.6, 22, j % 2 ? accent : secondary);
      for (const side of [-1, 1])
        at(s, side * 10.8, 4, 0.47, 8, 0.47, j % 2 ? accent : secondary);
    }
  }
  if (id === 4) {
    const x = 138,
      z = 112;
    part(x, 0.015, z, 67, 0.12, 67, 0xd6c8af, 0, tower);
    part(x, -0.01, z + 125, 21, 0.22, 124, 0xe3d9c9);
    for (let i = 0; i < 42; i++) {
      const a = (i * Math.PI) / 21;
      if (Math.abs(Math.cos(a)) < 0.16) continue;
      const u = x + 70 * Math.cos(a),
        v = z + 70 * Math.sin(a);
      part(u, 3.5, v, 0.95, 7, 0.95, 0x754634);
      part(u, 8, v, 4, 11, 4, 0x236358, 0, cone);
    }
    for (let j = 0; j < 3; j++) {
      part(
        x,
        j * 1.6 + 0.7,
        z,
        61 - j * 5,
        1.6,
        61 - j * 5,
        0xf4ebdc,
        0,
        tower,
      );
      for (let i = 0; i < 52; i++) {
        const a = (i * Math.PI) / 26;
        part(
          x + (59 - j * 5) * Math.cos(a),
          j * 1.6 + 2,
          z + (59 - j * 5) * Math.sin(a),
          0.53,
          1.8,
          0.53,
          0xfff5dc,
        );
      }
    }
    for (let j = 0; j < 3; j++) {
      const y = 5 + j * 14,
        r = 28 - j * 5;
      part(x, y + 5, z, r - 4, 11, r - 4, 0xa33926, 0, tower);
      for (let i = 0; i < 24; i++) {
        const a = (i * Math.PI) / 12;
        part(
          x + (r - 4) * Math.cos(a),
          y + 5,
          z + (r - 4) * Math.sin(a),
          0.8,
          10,
          0.8,
          0xe0a955,
        );
      }
      for (let i = 0; i < 36; i++) {
        const a = (i * Math.PI) / 18;
        part(
          x + (r - 4) * Math.cos(a),
          y + 5,
          z + (r - 4) * Math.sin(a),
          1.7,
          6,
          0.7,
          0x693334,
          a - Math.PI / 2,
        );
        part(
          x + (r + 3) * Math.cos(a),
          y + 10,
          z + (r + 3) * Math.sin(a),
          1.25,
          0.7,
          1.1,
          0xffce79,
          a,
        );
      }
      part(x, y + 10, z, r + 3, 1.6, r + 3, 0x149998, 0, tower);
      part(x, y + 11, z, r + 6, 0.8, r + 6, 0xffc15b, 0, tower);
      part(x, y + 15, z, r + 6, 8, r + 6, 0x164385, 0, cone);
    }
    part(x, 52.5, z, 4, 1.3, 4, 0xffc740, 0, tower);
    part(x, 54.1, z, 2.4, 2.8, 2.4, 0xffbd29, 0, rock);
    part(x, 56.8, z, 1.4, 4, 1.4, 0xffc740, 0, cone);
  }
  if (id === 5) {
    const x = 136,
      z = 100;
    part(x, 0, z, 87, 0.25, 70, 0xbcb5ad, 0, tower);
    part(-60, 0, 112, 98, 0.28, 92, 0xcfc9ba);
    part(6, 0, 111, 51, 0.21, 28, 0xe4ddd4);
    for (let j = 0; j < 12; j++) {
      const px = 68 + 11 * j;
      part(px, 3.1, 45, 0.33, 6.2, 0.33, 0x323f52);
      part(px, 5.2, 45, 3.5, 1.65, 0.3, j % 2 ? 0x22b7da : 0xeb5842);
    }
    part(x, 13, z, 68, 26, 50, 0x9b4946, 0, tower);
    for (let i = 0; i < 60; i++) {
      const a = (i * Math.PI) / 30;
      const px = x + 72 * Math.cos(a),
        pz = z + 54 * Math.sin(a);
      for (const sign of [-1, 1])
        part(
          px,
          15,
          pz,
          1.25,
          37 + 5 * Math.cos(a * 2),
          1.25,
          0xf3e7d8,
          a + Math.PI / 2,
          cube,
          sign * (0.38 + 0.22 * Math.sin(i)),
        );
      part(
        px,
        30 + 2 * Math.cos(2 * a),
        pz,
        10,
        1.4,
        2,
        0xffffff,
        a + Math.PI / 2,
      );
    }
    for (const side of [-1, 1])
      for (let i = 0; i < 10; i++)
        for (let j = 0; j < 4; j++)
          part(
            -60 + 37 * side,
            3 + j * 6.5,
            82 + 6.6 * i,
            1,
            3.7,
            3.9,
            (i + j) % 3 ? 0x4acdeb : 0x5da7ef,
            0,
            rock,
          );
    part(-60, 13, 112, 74, 26, 67, 0x2283c7);
    for (let i = 0; i < 12; i++)
      for (let j = 0; j < 4; j++)
        part(
          -93 + 6 * i,
          3 + j * 6.5,
          78,
          3.6,
          3.8,
          1,
          (i + j) % 2 ? 0x52dcfa : 0x498ade,
          0,
          rock,
        );
  }
  if (id === 6) {
    for (const [x, z] of [
      [113, -47],
      [-121, -56],
    ]) {
      part(x, 0, z, 70, 0.36, 49, 0x807675);
      part(x, 4, z + 14.7, 7.9, 8, 0.55, 0x281d29);
      part(x, 7.6, z + 14.7, 4, 4, 0.52, 0x281d29, 0, rock);
      for (let j = 0; j < 4; j++)
        part(x, 1 + j * 3, z, 40.8, 0.3, 29.8, 0xa49783);
      for (let j = -5; j <= 5; j++) {
        part(x + j * 3.5, 12.8, z + 14, 0.46, 2, 0.46, 0xccc1ac);
        if (Math.abs(j) < 5)
          part(x + j * 3.5, 17, z + 11.8, 0.56, 10, 0.54, 0x8d3328);
        if (j % 2 === 0)
          part(x + j * 3.5, 10, z + 15, 0.8, 1.3, 0.8, 0xff5728, 0, rock);
      }
      part(x, 13.6, z + 14, 36, 0.35, 0.4, 0xe1c6a9);
      part(x, 6, z, 40, 12, 29, 0x75676a);
      for (let j = 0; j < 2; j++) {
        const y = 12 + j * 14;
        part(
          x,
          y + 6,
          z,
          34 - j * 6,
          12,
          23 - j * 5,
          x > 0 ? 0xbe412c : 0x615552,
        );
        for (let i = -2; i <= 2; i++)
          part(x + i * 5, y + 6, z + 11.6 - j * 2.5, 2.4, 5, 0.3, 0xffedb9);
        for (let i = 0; i < 7; i++)
          part(
            x,
            y + 12 + i,
            z,
            45 - j * 6 - i * 4,
            1.2,
            32 - j * 6 - i * 3,
            i === 0 ? 0xeaba70 : 0x20334d,
          );
      }
      part(x, 45, z, 19, 1.3, 1.4, 0xf4b546);
    }
  }
  for (let i = 0; i < Math.floor(L / 13); i++) {
    const s = i * 13;
    for (const side of [-1, 1]) {
      const p = point(s, side * ((id === 2 ? 23 : 19) + Math.sin(i * 14) * 3));
      const x = p.x,
        z = p.z;
      const h = 6 + 2 * Math.sin(i * 31);
      if (id === 1 || id === 4 || id === 5) {
        part(
          x,
          -0.14,
          z,
          10,
          0.16,
          10,
          id === 1 ? 0xffd489 : 0x739a5c,
          0,
          tower,
        );
        part(x, h / 2, z, 0.64, h, 0.64, 0x805132);
        if (id === 1) {
          for (let j = 0; j < 7; j++)
            part(
              x,
              h,
              z,
              4,
              0.5,
              1.1,
              j % 2 ? 0x138b66 : 0x51ac63,
              j * 0.92,
              rock,
              0.31,
            );
        } else {
          part(
            x,
            h,
            z,
            3,
            3.7,
            3,
            id === 4 && i % 3 === 1 ? 0xffabc5 : i % 2 ? 0x257664 : 0x43863f,
            0,
            rock,
          );
        }
      } else if (id === 2) {
        for (let j = 0; j < 3; j++)
          part(
            x + side * j,
            h * j * 0.62,
            z,
            6 - j * 0.4,
            h * 0.6,
            6 - j * 0.6,
            j === 1 ? 0xffb562 : secondary,
            0,
            rock,
          );
      } else if (id === 3) {
        if (i % 4 === 2) continue;
        const height = h * ((i % 3) + 1);
        at(s, side * 25, height / 2, 11, height, 13, 0x29365c);
        for (let j = 2; j < height; j += 3)
          at(s, side * 18.45, j, 9, 0.36, 0.2, i % 2 ? accent : secondary);
      } else {
        at(s, side * 20, 2.6, 11, 5.2, 9, 0x716671);
        for (let j = 0; j < 5; j++)
          at(s, side * 20, 5.2 + j * 0.63, 12, 0.73, 12 - j * 2, 0x202c43);
        at(s, side * 15.3, 2.4, 3, 4, 0.46, 0x8f3127);
        for (const l of [-3, 3]) {
          at(s + l, side * 15.25, 2.7, 2.2, 2, 0.6, 0xffedb9);
          at(s + l * 0.68, side * 14.5, 4, 0.54, 0.76, 0.54, 0xff5728, rock);
        }
      }
    }
  }
  for (const { geo, color, matrices } of groups.values()) {
    const material =
      night && [accent, secondary, 0xffedb9, 0xff5728].includes(color)
        ? new T.MeshBasicMaterial({ color })
        : new T.MeshStandardMaterial({ color });
    const batch = new T.InstancedMesh(geo, material, matrices.length);
    matrices.forEach((m, i) => batch.setMatrixAt(i, m));
    scene.add(batch);
  }
  scene.add(new T.HemisphereLight(0xfffaff, 0xffe2cc, night ? 1.27 : 1.8));
  const sun = new T.DirectionalLight(0xfff5d9, night ? 1.15 : 2.15);
  sun.position.set(-60, 100, 50);
  scene.add(sun);
  return scene;
}
