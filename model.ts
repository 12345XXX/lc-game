import { goldDragon } from "./dragon.ts";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
export function paint(w, h, draw) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  draw(c.getContext("2d"), w, h);
  const t = new T.CanvasTexture(c);
  t.colorSpace = T.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
export function label(text, bg, color = "#fff") {
  return paint(768, 160, (g, w, h) => {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = color;
    g.font = "900 96px sans-serif";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.fillText(text, w / 2, h * 0.52, w * 0.91);
  });
}
export function mesh(parent, geo, color, x, y, z) {
  const obj = new T.Mesh(
    geo,
    color.isMaterial
      ? color
      : new T.MeshStandardMaterial(
          color.isTexture ? { map: color } : { color },
        ),
  );
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
export function kart(k) {
  const root = new T.Group(),
    ink = 0x182136,
    white = 0xfff6de,
    c = [0xffa113, 0x4694ff, 0xfd4132, 0x36be91, 0x7655cc, 0xa0e8ff, 0xcf082f][
      k
    ],
    trim = [
      0xe34a22, 0x1439ca, 0x80253b, 0x134d44, 0x352454, 0x1363a7, 0x470b21,
    ][k];
  const box = (x, y, z, w, h, d, m, r = 0.1) =>
    mesh(root, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z);
  const ball = (x, y, z, w, h, d, m) => {
    let v = mesh(root, new T.SphereGeometry(1, 28, 18), m, x, y, z);
    v.scale.set(w, h, d);
    return v;
  };
  const disk = (x, y, z, r, w, m) => {
    let v = mesh(root, new T.CylinderGeometry(r, r, w, 32), m, x, y, z);
    v.rotation.z = Math.PI / 2;
    return v;
  };
  let shimmer;
  if (k === 7) {
    shimmer = goldDragon(root, paint);
  } else if (k === 6) {
    const glass = new T.MeshStandardMaterial({
      color: 0x102236,
      roughness: 0.16,
      metalness: 0.35,
    });
    const lamp = new T.MeshBasicMaterial({ color: 0xe0ffff });
    const tail = new T.MeshBasicMaterial({ color: 0xff3746 });
    const cyan = new T.MeshBasicMaterial({ color: 0x35dfff });
    box(0, 0.32, 0, 2.21, 0.26, 3.54, ink, 0.12);
    box(0, 0.59, 0, 2.24, 0.57, 3.64, c, 0.26);
    ball(0, 0.79, -0.16, 1.02, 0.66, 1.3, c);
    ball(0, 0.84, -0.15, 0.96, 0.6, 1.26, glass);
    ball(0, 0.93, -0.13, 0.92, 0.55, 1.15, glass);
    box(0, 0.85, 1.12, 1.68, 0.19, 1.27, c).rotation.x = 0.15;
    box(0, 0.48, 1.81, 1.51, 0.16, 0.06, ink);
    box(0, 0.76, -1.76, 2.08, 0.3, 0.12, ink);
    box(0, 0.86, -1.83, 1.97, 0.045, 0.045, tail);
    box(0, 1.01, -1.61, 2.13, 0.08, 0.28, trim);
    for (const a of [-1, 1]) {
      box(a * 0.98, 0.74, 0, 0.41, 0.42, 3.26, c, 0.2);
      box(a * 0.85, 0.78, 1.64, 0.53, 0.079, 0.22, lamp, 0.039).rotation.y =
        a * 0.47;
      box(a * 1.12, 0.95, 0.48, 0.28, 0.1, 0.19, ink);
      box(a * 0.82, 0.73, -1.84, 0.37, 0.066, 0.04, tail);
      box(a * 0.52, 0.42, -1.81, 0.56, 0.24, 0.14, ink);
      box(a * 0.52, 0.42, -1.89, 0.4, 0.07, 0.04, cyan);
      for (const b of [-1.08, 1.12]) {
        ball(a * 0.94, 0.79, b, 0.3, 0.25, 0.65, c);
        disk(a * 1.08, 0.414, b, 0.412, 0.36, ink);
        disk(a * 1.268, 0.414, b, 0.312, 0.028, 0xbbc4d3);
        disk(a * 1.29, 0.414, b, 0.262, 0.022, ink);
        for (let j = 0; j < 5; j++)
          box(
            a * 1.31,
            0.414,
            b,
            0.03,
            0.54,
            0.034,
            0x8797b1,
            0.012,
          ).rotation.x = (j * Math.PI) / 5;
        disk(a * 1.33, 0.414, b, 0.103, 0.03, c);
      }
    }
    const plate = label("ROADSTER", "#101927");
    mesh(
      root,
      new T.PlaneGeometry(0.95, 0.19),
      plate,
      0,
      0.687,
      -1.834,
    ).rotation.y = Math.PI;
  } else {
    box(0, 0.38, 0, 1.65, 0.34, 2.76, ink);
    box(0, 0.63, 0, 1.67, 0.5, 2.68, c, 0.2);
    box(0, 0.69, 1.24, 1.92, 0.42, 0.58, trim, 0.17);
    box(0, 0.79, 1.26, 1.82, 0.27, 0.59, c);
    box(0, 0.94, 0.78, 1.4, 0.31, 0.91, c, 0.14);
    box(0, 1, -0.8, 1.27, 0.82, 0.48, ink, 0.23);
    box(0, 1.19, -1.28, 2, 0.15, 0.44, trim, 0.07);
    for (const a of [-1, 1]) {
      box(a * 0.55, 1, -1.28, 0.1, 0.4, 0.16, ink);
      box(a * 0.89, 0.62, 0, 0.36, 0.51, 0.99, trim);
      box(a * 0.92, 0.72, 0, 0.36, 0.32, 1, c);
      box(
        a * 0.66,
        0.82,
        1.54,
        0.34,
        0.14,
        0.055,
        new T.MeshBasicMaterial({ color: 0xfff8ca }),
      );
      box(a * 0.58, 0.68, -1.35, 0.38, 0.13, 0.08, 0xff2222);
      for (const b of [-0.91, 0.97]) {
        const x = a * 1.01;
        disk(x, 0.45, b, 0.443, 0.41, ink);
        for (const u of [-1, 1]) {
          let t = mesh(
            root,
            new T.TorusGeometry(0.378, 0.068, 10, 32),
            ink,
            x + u * 0.18,
            0.45,
            b,
          );
          t.rotation.y = Math.PI / 2;
        }
        disk(a * 1.252, 0.45, b, 0.31, 0.036, white);
        disk(a * 1.279, 0.45, b, 0.252, 0.04, trim);
        disk(a * 1.31, 0.45, b, 0.112, 0.04, c);
        for (let j = 0; j < 6; j++)
          disk(
            a * 1.309,
            0.45 + Math.cos(j * 1.047) * 0.183,
            b + Math.sin(j * 1.047) * 0.183,
            0.032,
            0.02,
            ink,
          );
      }
      ball(a * 0.43, 1.12, 0.44, 0.18, 0.19, 0.17, white);
    }
    box(0, 0.62, 1.55, 0.64, 0.15, 0.05, ink);
    ball(0, 1.22, -0.13, 0.52, 0.52, 0.46, trim);
    if (k === 0) {
      for (const a of [-1, 1]) {
        ball(0.48 * a, 2.22, -0.28, 0.29, 0.5, 0.22, c).rotation.z = -a * 0.35;
        ball(0.49 * a, 2.26, -0.17, 0.184, 0.33, 0.14, 0xc36130).rotation.z =
          -a * 0.35;
      }
      ball(0, 1.81, -0.15, 0.796, 0.72, 0.716, c);
      for (const a of [-1, 1]) {
        ball(0.28 * a, 1.62, 0.373, 0.401, 0.301, 0.224, white);
        ball(0.32 * a, 1.92, 0.507, 0.074, 0.099, 0.059, ink);
        ball(0.32 * a - 0.023, 1.95, 0.562, 0.02, 0.022, 0.014, white);
        ball(0.33 * a, 2.096, 0.419, 0.089, 0.044, 0.042, white);
        ball(0.51 * a, 1.735, 0.449, 0.094, 0.045, 0.035, 0xff9463);
      }
      ball(0, 1.478, 0.62, 0.13, 0.117, 0.07, ink);
      ball(0, 1.417, 0.673, 0.089, 0.093, 0.039, 0xff7474);
      ball(0, 1.662, 0.572, 0.308, 0.204, 0.2, white);
      ball(0, 1.744, 0.753, 0.123, 0.084, 0.064, ink);
      const tail = mesh(
        root,
        new T.TorusGeometry(0.22, 0.125, 10, 28, 5.1),
        c,
        0,
        1.51,
        -0.91,
      );
      tail.rotation.z = -1.1;
      ball(0, 1.33, -0.97, 0.13, 0.12, 0.11, white);
    } else if (k === 3) {
      // Bamboo buggy with a panda pilot and an open roll cage.
      for (const a of [-1, 1]) {
        ball(0.47 * a, 2.26, -0.17, 0.245, 0.25, 0.2, ink);
        box(0.87 * a, 1.19, -0.71, 0.1, 0.94, 0.13, trim).rotation.x = 0.3;
        box(0.89 * a, 1.04, 0.9, 0.44, 0.23, 1.14, c);
        box(0.85 * a, 1.56, -1.1, 0.22, 0.23, 1.08, 0xf5c444).rotation.x =
          -0.25;
      }
      box(0, 1.56, -0.62, 1.83, 0.15, 0.16, trim);
      ball(0, 1.82, -0.09, 0.74, 0.64, 0.65, white);
      for (const a of [-1, 1]) {
        ball(0.29 * a, 1.83, 0.49, 0.19, 0.235, 0.075, ink).rotation.z =
          -a * 0.45;
        ball(0.27 * a, 1.88, 0.557, 0.05, 0.061, 0.025, white);
      }
      ball(0, 1.62, 0.531, 0.11, 0.073, 0.05, ink);
      box(0, 1.1, 0.93, 0.29, 0.06, 1, 0xf5c444);
    } else if (k === 4) {
      // A streamlined whale with a split fluke on the rear wing.
      ball(0, 1.76, -0.04, 0.79, 0.61, 0.91, c);
      ball(0, 1.52, 0.36, 0.66, 0.36, 0.55, 0xc3eaff);
      for (const a of [-1, 1]) {
        ball(a * 0.49, 1.82, 0.61, 0.086, 0.11, 0.07, ink);
        ball(a * 0.475, 1.86, 0.67, 0.026, 0.034, 0.02, white);
        ball(a * 0.82, 1.53, -0.15, 0.38, 0.12, 0.31, c).rotation.z = -a * 0.4;
        ball(a * 0.34, 1.66, -1.32, 0.47, 0.13, 0.23, c).rotation.z = a * 0.5;
        box(a * 0.96, 0.99, 0.27, 0.25, 0.2, 1.89, 0xbd90ff, 0.09);
      }
      ball(0, 1.36, -1.28, 0.19, 0.39, 0.15, trim);
      for (let j = 0; j < 3; j++)
        ball(
          0.14 * (j - 1),
          2.51 + (j % 2) * 0.13,
          -0.1,
          0.055,
          0.13,
          0.06,
          0x68f4ff,
        ).rotation.z = 0.6 * (1 - j);
    } else if (k === 5) {
      ball(0, 1.78, -0.13, 0.68, 0.59, 0.64, white);
      for (const a of [-1, 1]) {
        mesh(
          root,
          new T.ConeGeometry(0.32, 0.86, 4),
          white,
          0.45 * a,
          2.33,
          -0.14,
        ).rotation.z = -a * 0.22;
        mesh(
          root,
          new T.ConeGeometry(0.19, 0.53, 4),
          trim,
          0.46 * a,
          2.33,
          0.008,
        ).rotation.z = -a * 0.22;
        ball(0.28 * a, 1.86, 0.431, 0.061, 0.099, 0.051, ink);
        ball(0.43 * a, 1.62, 0.23, 0.35, 0.18, 0.24, white).rotation.z =
          0.37 * a;
        box(1.02 * a, 1, -1.11, 0.12, 0.86, 0.81, trim).rotation.x = -0.37;
        box(0.92 * a, 0.8, 1.37, 0.28, 0.18, 0.82, trim).rotation.y = -a * 0.35;
      }
      ball(0, 1.63, 0.48, 0.24, 0.17, 0.22, white);
      ball(0, 1.7, 0.686, 0.082, 0.058, 0.055, ink);
      ball(0, 1.24, -0.19, 0.61, 0.16, 0.55, 0xff634d);
      box(0, 1.42, -1.29, 2.32, 0.1, 0.48, c);
    } else {
      if (k === 2) {
        for (const a of [-1, 1]) {
          box(a * 0.94, 1.28, -1.21, 0.13, 0.69, 0.68, c).rotation.x = -0.4;
          box(a * 0.82, 0.57, 1.55, 0.63, 0.1, 0.48, ink);
        }
        box(0, 1.55, -1.33, 2.02, 0.1, 0.48, ink);
        box(0, 1.14, 1.02, 0.31, 0.12, 1.06, white).rotation.x = 0.16;
        box(0, 2.43, -0.33, 0.18, 0.34, 0.83, trim).rotation.x = -0.28;
      }
      ball(0, 1.84, -0.13, 0.715, 0.703, 0.69, k === 1 ? 0xf7fcff : c);
      box(0, 1.835, 0.32, 1.27, 0.657, 0.53, ink, 0.26);
      for (const a of [-1, 1]) {
        disk(0.68 * a, 1.82, -0.13, 0.294, 0.16, trim);
        disk(0.77 * a, 1.82, -0.13, 0.217, 0.05, c);
        box(
          0.227 * a,
          1.849,
          0.59,
          0.094,
          0.235,
          0.046,
          new T.MeshBasicMaterial({ color: k === 1 ? 0x69ffff : 0xffbc56 }),
        );
      }
      for (let j = -2; j < 3; j++)
        box(
          j * 0.119,
          1.83,
          -0.816,
          0.072,
          [0.14, 0.32, 0.47, 0.28, 0.16][j + 2],
          0.052,
          k === 1 ? c : white,
        );
      if (k === 1) box(0, 2.48, -0.14, 0.28, 0.27, 0.24, c).rotation.z = 0.65;
    }
    const decal = label(
      ["柴 柴", "豆包 AI", "RACING 03", "竹 林", "NIGHT 05", "POLAR 06"][k],
      ["#bc391a", "#1a45cb", "#74152a", "#134d44", "#352454", "#1363a7"][k],
    );
    mesh(root, new T.PlaneGeometry(0.83, 0.18), decal, 0, 0.952, 1.495);
    mesh(
      root,
      new T.PlaneGeometry(1.11, 0.23),
      decal,
      0,
      0.737,
      -1.355,
    ).rotation.y = Math.PI;
  }
  const shade = paint(128, 128, (g) => {
    const r = g.createRadialGradient(64, 64, 3, 64, 64, 64);
    r.addColorStop(0, "#10152ac0");
    r.addColorStop(1, "#10152a00");
    g.fillStyle = r;
    g.fillRect(0, 0, 128, 128);
  });
  const shadow = mesh(
    root,
    new T.PlaneGeometry(4.3, 4.8),
    new T.MeshBasicMaterial({
      map: shade,
      transparent: true,
      depthWrite: false,
    }),
    0,
    0.035,
    0,
  );
  shadow.rotation.x = -Math.PI / 2;
  const jets = new T.Group(),
    sparks = new T.Group();
  jets.position.z = k === 6 || k === 7 ? -1.88 : -1.3;
  for (const side of [-1, 1]) {
    for (const size of k === 7 ? [] : [1, 0.56]) {
      const flame = mesh(
        jets,
        new T.ConeGeometry(0.19 * size, 1.7 * size, 12),
        new T.MeshBasicMaterial({
          color: size === 1 ? 0x149eff : 0xeaffff,
          transparent: true,
          opacity: 0.83,
        }),
        side * 0.51,
        0.42,
        -0.78 * size,
      );
      flame.rotation.x = -Math.PI / 2;
    }
    for (let j = 0; j < 7; j++) {
      const spark = mesh(
        sparks,
        new T.BoxGeometry(0.045, 0.04, 0.34),
        new T.MeshBasicMaterial({ color: j % 2 ? 0xffc834 : 0xfffaf1 }),
        side * (1 + j * 0.065),
        0.08 + (j % 3) * 0.084,
        -j * 0.16,
      );
      spark.rotation.y = -side * 0.27;
    }
  }
  jets.visible = sparks.visible = false;
  root.add(jets, sparks);
  const ring = mesh(
    root,
    new T.RingGeometry(0.93, 1, 48),
    new T.MeshBasicMaterial({
      color: [
        0xffb429, 0x53deff, 0xff4720, 0x27ff9e, 0xcd83ff, 0x95faff, 0x35dfff,
        0xffb617,
      ][k],
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
    }),
    0,
    0.13,
    0,
  );
  ring.rotation.x = -Math.PI / 2;
  ring.visible = false;
  if (k === 6 || k === 7) {
    const base = new T.Group();
    base.add(root, shadow, ring);
    base.userData.effects = { jets, sparks, ring, shadow, body: root, shimmer };
    return base;
  }
  root.userData.effects = { jets, sparks, ring, shadow };
  return root;
}
