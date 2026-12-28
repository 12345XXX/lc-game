import { district, streets } from "./district.ts";
import * as T from "three";
import { L, point, corners } from "./race.ts";
import { label, paint, mesh } from "./model.ts";
import data from "./blocks.json";
const blocks = data as [string, number[][]][];
export function city() {
  const scene = new T.Scene();
  scene.fog = new T.FogExp2(0xd9e2ea, 0.0031);
  const sky = paint(4, 512, (g) => {
    const c = g.createLinearGradient(0, 0, 0, 512);
    c.addColorStop(0, "#588bd1");
    c.addColorStop(0.59, "#afcfea");
    c.addColorStop(1, "#fff6df");
    g.fillStyle = c;
    g.fillRect(0, 0, 4, 512);
  });
  scene.background = sky;
  const cube = new T.BoxGeometry(),
    leaf = new T.DodecahedronGeometry(1);
  const batch = new Map();
  function obj(x, y, z, w, h, d, c, a = 0, geo: T.BufferGeometry = cube) {
    const key = geo.id + ":" + (c.uuid || c);
    if (!batch.has(key)) batch.set(key, { geo, c, m: [] });
    const o = new T.Object3D();
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.y = -a;
    o.updateMatrix();
    batch.get(key).m.push(o.matrix);
  }
  function sign(d, l, y, w, h, name, col) {
    const p = point(d, l);
    mesh(
      scene,
      new T.PlaneGeometry(w, h),
      label(name, col),
      p.x,
      y,
      p.z,
    ).rotation.y = -Math.PI / 2 - p.angle;
  }
  obj(-300, -0.41, 630, 1600, 0.4, 1600, 0x83916b);
  obj(-250, -0.14, 760, 1020, 0.1, 22, 0x47bacc, -0.142);
  const asphalt = paint(512, 512, (g) => {
    g.fillStyle = "#555759";
    g.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 55000; i++) {
      g.fillStyle = i % 2 ? "#ffffff13" : "#00000018";
      g.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }
  });
  asphalt.wrapT = T.RepeatWrapping;
  asphalt.repeat.y = L / 20;
  function ribbon(l, r, y, c) {
    const pos = [],
      uv = [],
      ids = [];
    for (let j = 0; j <= 1600; j++) {
      for (const v of [l, r]) {
        const p = point((L * j) / 1600, v);
        pos.push(p.x, y, p.z);
        uv.push(v === l ? 0 : 1, j / 1600);
      }
      let n = j * 2;
      if (j) ids.push(n - 2, n - 1, n, n, n - 1, n + 1);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
    geo.setIndex(ids);
    geo.computeVertexNormals();
    mesh(scene, geo, c, 0, 0, 0);
  }
  ribbon(-12, 12, -0.07, 0xc3c3be);
  ribbon(-10.5, 10.5, 0, asphalt);
  for (const a of [-1, 1]) {
    ribbon(9.5 * a - 0.1, 9.5 * a + 0.1, 0.01, 0xffffef);
    ribbon(0.16 * a - 0.06, 0.16 * a + 0.06, 0.01, 0xffca4b);
  }
  function road(d, l, y, w, h, b, c, geo: T.BufferGeometry = cube) {
    const p = point(d, l);
    obj(p.x, y, p.z, w, h, b, c, p.angle, geo);
  }
  // One cutout per panel instead of six thin boxes drawn around the full lap.
  const bars = new T.PlaneGeometry();
  const rail = paint(224, 96, (g) => {
    g.fillStyle = "#d6d6cd";
    for (let i = 1; i < 7; i++) g.fillRect(i * 32 - 2, 0, 4, 96);
  });
  rail.anisotropy = 1;
  const panels = Math.ceil(L / 1.98);
  for (let j = 0; j < panels; j++)
    for (const a of [-1, 1]) {
      const d = (j * L) / panels;
      const corner = d < 6 || corners.some((v) => Math.abs(v.d - d) < 44);
      if (corner)
        road(
          d,
          10.57 * a,
          0.415,
          2.14,
          0.82,
          0.64,
          j % 4 < 2 ? 0xe04432 : 0xfff7dd,
        );
      else {
        road(d, 10.57 * a, 0.09, 2.06, 0.22, 0.34, 0xbabbbc);
        road(d, 10.57 * a, 0.72, 0.072, 1.26, 0.073, 0xc1c5c7);
        for (const y of [0.41, 1.24])
          road(d, 10.57 * a, y, 2.07, 0.065, 0.065, 0xd9dad6);
        road(d, 10.57 * a, 0.82, L / panels, 0.82, 1, rail, bars);
      }
      if (j % 5 === 0) road(d, 5 * a, 0.019, 4, 0.02, 0.135, 0xffffff);
      if (j % 14 === 0) {
        road(d, 12 * a, 4, 0.17, 8, 0.17, 0x354554);
        road(d, 8.85 * a, 8, 0.17, 0.18, 6.45, 0x354554);
        road(d, 6.2 * a, 7.88, 0.54, 0.14, 1.92, 0xfff2ca);
      }
    }
  for (let j = 0; j < 20; j++)
    for (let i = 0; i < 3; i++)
      road(
        i - 1,
        j - 9.5,
        0.024,
        1,
        0.018,
        1,
        (i + j) % 2 ? 0xffffff : 0x242535,
      );
  function gate(d: number, title: string, bg: string) {
    for (const side of [-1, 1])
      road(d, side * 10.8, 3.85, 0.62, 7.7, 0.59, 0x263246);
    road(d, 0, 7.7, 0.55, 2.8, 22, 0x192740);
    sign(d - 0.31, 0, 7.7, 16, 2.68, title, bg);
  }
  gate(0, "太阳宫  /  FINISH", "#ea3927");
  gate(825, "滨河环道   /   RIVER LOOP", "#145485");
  gate(1200, "双回头弯    ↱  ↱", "#c44b1c");
  gate(1697, "连续 S 弯   /   S CURVES", "#115a88");
  gate(2180, "返回太阳宫   /   FINAL", "#12736d");
  road(359, 0, 0.018, 2.5, 0.02, 20, 0x924639);
  for (let j = -9; j <= 9; j++) road(364, j, 0.028, 5, 0.02, 0.48, 0xede8dd);
  for (const { d, dir, index } of corners.slice(0, 12)) {
    sign(
      d - 51,
      -dir * 10.7,
      2.75,
      4.75,
      1.65,
      (dir > 0 ? "↱  " : "↰  ") + String(index).padStart(2, "0"),
      "#135585",
    );
    for (let m = -24; m <= 24; m += 12) {
      road(d + m, -dir * 10.9, 1.45, 0.14, 2.8, 0.18, 0x38404b);
      sign(
        d + m - 0.16,
        -dir * 10.9,
        2.14,
        2.6,
        1.44,
        dir > 0 ? "❯ ❯" : "❮ ❮",
        dir > 0 ? "#ed4925" : "#106da3",
      );
    }
  }
  function facade(type) {
    return paint(512, 512, (g, w, h) => {
      const grad = g.createLinearGradient(0, 0, 120, h);
      grad.addColorStop(0, type === 0 ? "#a2dcff" : "#dce6e8");
      grad.addColorStop(1, type === 0 ? "#25578a" : "#bfa997");
      g.fillStyle = grad;
      g.fillRect(0, 0, w, h);
      for (let j = 0; j < 8; j++)
        for (let i = 0; i < 12; i++) {
          g.fillStyle =
            type === 0
              ? "rgba(9,52,113," + (0.12 + Math.random() * 0.36) + ")"
              : type === 1
                ? "#53809a"
                : "#485f73";
          g.fillRect(
            i * 43,
            j * 64,
            type === 0 ? 42 : 32,
            type === 0 ? 62 : 42,
          );
        }
    });
  }
  const frontage = district(obj, road, sign);
  streets(obj, road);
  const fac = [facade(1), facade(2)];
  for (const [i, [name, pts]] of blocks.entries()) {
    if (name === "太阳宫") continue;
    const gj = name === "冠捷大厦",
      mall = name === "凯德MALL";
    const height = gj
      ? 65
      : mall
        ? 27
        : name === "太阳宫广场"
          ? 17
          : 32 + ((i * 17) % 42);
    const shape = new T.Shape(pts.map(([x, z]) => new T.Vector2(x, -z)));
    mesh(scene, new T.ShapeGeometry(shape), 0xdcdaca, 0, height, 0).rotation.x =
      -Math.PI / 2;
    if (mall || gj || name === "太阳宫广场") {
      frontage(name, pts, height);
      continue;
    }
    for (let j = 1; j < pts.length; j++) {
      const [x, z] = pts[j - 1],
        [u, v] = pts[j],
        w = Math.hypot(u - x, v - z),
        a = Math.atan2(v - z, u - x);
      const nx = Math.max(1, Math.round(w / 26)),
        ny = Math.max(1, Math.round(height / 30));
      for (let ix = 0; ix < nx; ix++)
        for (let iy = 0; iy < ny; iy++) {
          const f = (ix + 0.5) / nx;
          obj(
            x + (u - x) * f,
            ((iy + 0.5) * height) / ny,
            z + (v - z) * f,
            w / nx + 0.06,
            height / ny,
            0.32,
            fac[i % 2],
            a,
          );
        }
    }
  }
  for (const [d, name] of [[841, "坝 河"]] as const) {
    road(d, 11.5, 2.6, 0.22, 5.2, 0.22, 0x142c47);
    sign(d - 0.16, 11.5, 5.4, 7.7, 1.65, name, "#115dae");
  }
  // Connect the racing surface to the cross streets outside the barriers.
  for (const [x, z, u, v] of [
    [-466, 577, -655, 398],
    [-315, 418, -100, 110],
    [-315, 418, -575, 134],
    [29, 756, 161, 869],
    [-578, 844, -680, 870],
    [-568, 736, -710, 876],
  ]) {
    const len = Math.hypot(x - u, z - v),
      a = Math.atan2(v - z, u - x);
    obj((x + u) / 2, -0.05, (z + v) / 2, len, 0.055, 20, 0x626c78, a);
    for (let j = 19; j < len; j += 8)
      obj(
        x + (j * (u - x)) / len,
        -0.014,
        z + (j * (v - z)) / len,
        4,
        0.018,
        0.19,
        0xffffff,
        a,
      );
  }

  for (const d of [159, 327, 746, 1345]) {
    road(d, -11.8, 3.75, 0.24, 7.5, 0.24, 0x687881);
    road(d, -5.5, 7.3, 0.21, 0.21, 13, 0x687881);
    road(d, -4, 7, 0.35, 1, 3.5, 0x202b38);
    for (const j of [-1, 0, 1])
      road(
        d - 0.21,
        -4 + j,
        7,
        0.12,
        0.32,
        0.32,
        j === 1 ? 0x26ff9a : 0x43505b,
        leaf,
      );
  }
  for (const { geo, c, m } of batch.values()) {
    const instances = new T.InstancedMesh(
      geo,
      new T.MeshLambertMaterial(
        geo.type === "PlaneGeometry"
          ? { map: c, side: T.DoubleSide, alphaTest: 0.42 }
          : c.isTexture
            ? { map: c }
            : { color: c },
      ),
      m.length,
    );
    m.forEach((mat, i) => instances.setMatrixAt(i, mat));
    instances.castShadow = geo !== bars;
    scene.add(instances);
  }
  scene.traverse((o) => {
    if (o instanceof T.Mesh) o.receiveShadow = true;
  });
  return scene;
}
