import * as T from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type Point = [number, number, number];
const V = T.Vector3;
function spine(points: Point[]) {
  return new T.CatmullRomCurve3(points.map((p) => new V(...p)));
}
// Sweep a tapered circular cross section along a moving spine.
function sweep(
  parent: T.Group,
  mat: T.Material,
  points: Point[],
  radius: (u: number) => number,
  count = 12,
  sides = 8,
) {
  const path = spine(points);
  const geo = new T.BufferGeometry();
  const pos = new T.BufferAttribute(
    new Float32Array((count + 1) * (sides + 1) * 3),
    3,
  );
  const normal = pos.clone(),
    uv = [],
    indices = [];
  for (let i = 0; i <= count; i++)
    for (let j = 0; j <= sides; j++) {
      uv.push(j / sides, i / count);
      const a = i * (sides + 1) + j,
        b = a + sides + 1;
      if (i < count && j < sides) indices.push(a, a + 1, b, b, a + 1, b + 1);
    }
  geo.setIndex(indices);
  geo.setAttribute("position", pos);
  geo.setAttribute("normal", normal);
  geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
  const mesh = new T.Mesh(geo, mat);
  parent.add(mesh);
  const center = new V(),
    tangent = new V(),
    side = new V(),
    up = new V(),
    out = new V(),
    back = new V();
  function update() {
    up.set(0, 1, 0);
    for (let i = 0; i <= count; i++) {
      const t = i / count,
        r = radius(t);
      path.getPoint(t, center);
      path.getPoint(Math.max(0, t - 0.002), back);
      path
        .getPoint(Math.min(1, t + 0.002), tangent)
        .sub(back)
        .normalize();
      side.crossVectors(tangent, up);
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      side.normalize();
      up.crossVectors(side, tangent).normalize();
      for (let j = 0; j <= sides; j++) {
        const a = (2 * Math.PI * j) / sides;
        out
          .copy(up)
          .multiplyScalar(-Math.cos(a))
          .addScaledVector(side, -Math.sin(a));
        const k = i * (sides + 1) + j;
        normal.setXYZ(k, out.x, out.y, out.z);
        out.multiplyScalar(r).add(center);
        pos.setXYZ(k, out.x, out.y, out.z);
      }
    }
    pos.needsUpdate = normal.needsUpdate = true;
  }
  update();
  return { path, update, mesh };
}
// Batch rigid details by surface so each horn or claw doesn't cost a draw call.
function batch(group: T.Group) {
  const parts = new Map<T.Material, T.BufferGeometry[]>();
  for (const child of group.children) {
    if (!(child instanceof T.Mesh)) continue;
    child.updateMatrix();
    const list = parts.get(child.material) ?? [];
    list.push(child.geometry.applyMatrix4(child.matrix));
    parts.set(child.material, list);
  }
  group.clear();
  for (const [material, list] of parts) {
    group.add(new T.Mesh(mergeGeometries(list), material));
    for (const g of list) g.dispose();
  }
}
export function goldDragon(root: T.Group, paint) {
  const gold = new T.MeshStandardMaterial({
      color: 0xffb021,
      metalness: 0.34,
      roughness: 0.26,
      emissive: 0x713300,
    }),
    cream = new T.MeshStandardMaterial({ color: 0xffeba6, emissive: 0x542400 }),
    mane = new T.MeshStandardMaterial({ color: 0xec410c, emissive: 0x6b1300 }),
    red = new T.MeshStandardMaterial({ color: 0x941109 }),
    dark = new T.MeshStandardMaterial({ color: 0x240b24 }),
    jade = new T.MeshBasicMaterial({ color: 0x24ffdf }),
    glow = new T.MeshBasicMaterial({ color: 0xfffbb0 });
  const ball = (
    group: T.Group,
    material: T.Material,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
  ) => {
    const m = new T.Mesh(new T.SphereGeometry(1, 16, 12), material);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    group.add(m);
    return m;
  };
  const taper = (
    group: T.Group,
    material: T.Material,
    points: Point[],
    r: number,
  ) => sweep(group, material, points, (t) => r * (1 - t) ** 0.69);
  const head = new T.Group(),
    tail = new T.Group();
  root.add(head, tail);
  ball(head, gold, 0, 0, 0, 0.49, 0.42, 0.58);
  ball(head, red, 0, -0.185, 0.52, 0.35, 0.148, 0.495);
  ball(head, cream, 0, -0.245, 0.56, 0.34, 0.098, 0.47);
  ball(head, gold, 0, -0.035, 0.58, 0.344, 0.18, 0.472);
  ball(head, cream, 0, -0.02, 0.925, 0.342, 0.142, 0.224);
  ball(head, jade, 0, 0.331, 0.382, 0.085, 0.12, 0.08);
  for (const a of [-1, 1]) {
    // Branching antlers, blade-shaped ears and swept flame mane.
    taper(
      head,
      cream,
      [
        [a * 0.25, 0.26, -0.16],
        [a * 0.37, 0.54, -0.4],
        [a * 0.49, 0.63, -0.79],
        [a * 0.64, 0.97, -1.07],
      ],
      0.092,
    );
    taper(
      head,
      cream,
      [
        [a * 0.39, 0.54, -0.46],
        [a * 0.31, 0.8, -0.59],
        [a * 0.35, 0.94, -0.72],
      ],
      0.058,
    );
    taper(
      head,
      cream,
      [
        [a * 0.49, 0.64, -0.8],
        [a * 0.73, 0.71, -0.83],
        [a * 0.83, 0.81, -0.99],
      ],
      0.05,
    );
    taper(
      head,
      gold,
      [
        [a * 0.39, 0.09, -0.13],
        [a * 0.62, 0.27, -0.32],
        [a * 0.82, 0.34, -0.6],
      ],
      0.138,
    );
    for (let j = 0; j < 6; j++) {
      const h = 0.27 - j * 0.109;
      taper(
        head,
        j % 2 ? mane : red,
        [
          [a * 0.29, h, -0.04],
          [a * 0.48, h * 1.26, -0.33],
          [a * (0.48 + j * 0.038), h * 1.6, -0.64],
          [a * (0.56 + j * 0.037), h * 1.7 + 0.13, -1.12 + j * 0.067],
        ],
        0.16,
      );
    }
    ball(head, dark, a * 0.315, 0.08, 0.429, 0.167, 0.143, 0.118);
    ball(head, jade, a * 0.344, 0.086, 0.49, 0.114, 0.095, 0.092);
    ball(head, dark, a * 0.356, 0.082, 0.564, 0.034, 0.078, 0.032);
    ball(head, glow, a * 0.39, 0.127, 0.573, 0.033, 0.035, 0.028);
    taper(
      head,
      gold,
      [
        [a * 0.1, 0.128, 0.59],
        [a * 0.38, 0.222, 0.49],
        [a * 0.62, 0.36, 0.24],
      ],
      0.116,
    );
    ball(head, dark, a * 0.177, 0.083, 1.018, 0.067, 0.037, 0.074);
    taper(
      head,
      cream,
      [
        [a * 0.266, -0.09, 0.826],
        [a * 0.252, -0.265, 0.817],
      ],
      0.047,
    );
    taper(
      head,
      glow,
      [
        [a * 0.27, -0.034, 0.92],
        [a * 0.68, -0.07, 0.93],
        [a * 1.03, 0.112, 0.64],
        [a * 1.13, 0.013, 0.28],
        [a * 0.94, -0.126, 0.04],
        [a * 0.88, -0.05, -0.13],
      ],
      0.03,
    );
    taper(
      head,
      mane,
      [
        [a * 0.146, -0.29, 0.81],
        [a * 0.19, -0.51, 0.52],
        [a * 0.15, -0.614, 0.23],
      ],
      0.074,
    );
  }
  for (let i = -1; i <= 1; i++)
    taper(
      head,
      mane,
      [
        [0.13 * i, 0.328, 0.154],
        [0.18 * i, 0.47, -0.24],
        [0.13 * i, 0.432, -0.75],
        [0.15 * i, 0.58, -1.12],
      ],
      0.134,
    );
  batch(head);
  const scales = paint(512, 1024, (g, w, h) => {
    g.fillStyle = "#cf6607";
    g.fillRect(0, 0, w, h);
    for (let v = -1; v <= 24; v++)
      for (let u = -1; u <= 10; u++) {
        const x = ((u + (v % 2) * 0.5) * w) / 10,
          y = (v * h) / 24;
        const l = g.createLinearGradient(x, y - 31, x, y + 32);
        l.addColorStop(0, "#bc4a00");
        l.addColorStop(0.38, "#ffb512");
        l.addColorStop(0.84, "#ffe372");
        l.addColorStop(1, "#fffaba");
        g.fillStyle = l;
        g.strokeStyle = "#a94306";
        g.lineWidth = 3;
        g.beginPath();
        g.arc(x, y, 32, 0, Math.PI * 2);
        g.fill();
        g.stroke();
      }
    for (let y = 0; y < h; y += 32) {
      g.fillStyle = "#ffed9e";
      g.fillRect(0, y, 40, 29);
      g.fillRect(w - 40, y, 40, 29);
    }
  });
  const skin = new T.MeshStandardMaterial({
    map: scales,
    roughness: 0.24,
    metalness: 0.22,
    emissive: 0x4d1c00,
  });
  const pose: Point[] = [
    [-1.05, 1.31, 0.43],
    [-0.91, 0.92, 0.04],
    [-0.49, 0.52, 0.21],
    [0.17, 0.51, 0.39],
    [0.62, 0.85, 0.27],
    [0.96, 1.42, -0.04],
    [1.47, 1.61, -0.41],
    [1.93, 1.29, -0.55],
    [2.02, 0.69, -0.37],
    [2.49, 0.5, -0.02],
    [2.78, 0.83, 0.19],
  ];
  const body = sweep(
    root,
    skin,
    pose,
    (u) => 0.333 * (1 - 0.88 * u ** 1.62),
    64,
    18,
  );
  body.mesh.frustumCulled = false;
  const fin = new T.InstancedMesh(new T.ConeGeometry(1, 1, 6), mane, 23);
  fin.frustumCulled = false;
  root.add(fin);
  const limbs: T.Group[] = [];
  for (const z of [0, 1])
    for (const a of [-1, 1]) {
      const leg = new T.Group();
      limbs.push(leg);
      root.add(leg);
      sweep(
        leg,
        gold,
        [
          [0, 0, 0],
          [a * 0.32, -0.1, -0.11],
          [a * 0.47, -0.27, -0.28],
          [a * 0.54, -0.46, 0.09],
        ],
        (u) => 0.117 - 0.05 * u,
      );
      ball(leg, cream, a * 0.54, -0.46, 0.09, 0.115, 0.089, 0.127);
      for (const j of [-1, 0, 1])
        taper(
          leg,
          cream,
          [
            [a * 0.54 + j * 0.065, -0.45, 0.12],
            [a * 0.54 + j * 0.094, -0.46, 0.23],
            [a * 0.53 + j * 0.122, -0.56, 0.31],
          ],
          0.042,
        );
      batch(leg);
    }
  for (let i = -2; i <= 2; i++)
    taper(
      tail,
      i % 2 ? gold : mane,
      [
        [0, 0, 0],
        [0.07 * i, 0.14, -0.19],
        [0.13 * i, 0.18 + i * 0.04, -0.43],
        [0.15 * i, 0.4, -0.73 + Math.abs(i) * 0.09],
      ],
      0.095,
    );
  batch(tail);
  const flare = paint(96, 96, (g) => {
    const glow = g.createRadialGradient(48, 48, 0, 48, 48, 48);
    glow.addColorStop(0, "#fff");
    glow.addColorStop(0.24, "#ffcf39ae");
    glow.addColorStop(1, "#ff940000");
    g.fillStyle = glow;
    g.fillRect(0, 0, 96, 96);
    g.fillStyle = "#fffce3";
    g.beginPath();
    for (let i = 0; i < 8; i++) {
      const r = i % 2 ? 7 : 48;
      g.lineTo(
        48 + Math.cos((i * Math.PI) / 4) * r,
        48 + Math.sin((i * Math.PI) / 4) * r,
      );
    }
    g.fill();
  });
  const glint = new T.SpriteMaterial({
    map: flare,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const stars = Array.from({ length: 16 }, () => {
    const m = new T.Sprite(glint);
    root.add(m);
    return m;
  });
  const pearl = ball(root, jade, 0, 0, 0, 0.143, 0.143, 0.143);
  const halo = new T.Sprite(glint);
  halo.scale.setScalar(0.92);
  pearl.add(halo);
  halo.scale.multiplyScalar(7);
  const coils = [-1, 1].map(() =>
    sweep(root, glow, pose, (u) => 0.036 * Math.sin(u * Math.PI), 48, 5),
  );
  const matrix = new T.Object3D(),
    dir = new V(),
    pos = new V();
  function animate(time: number, active: boolean, preview = false, turn = 0) {
    const wave = time * (active ? 5 : 3.2);
    gold.emissiveIntensity = (active ? 1.25 : 0.54) + 0.24 * Math.sin(time * 3);
    skin.emissiveIntensity = active ? 1.45 : 0.72;
    body.path.points.forEach((p, i) => {
      const u = i / 10;
      if (preview) {
        p.set(...pose[i]);
        p.y += 0.09 * Math.sin(wave - u * 5);
        p.x -= 0.48;
      } else
        p.set(
          (0.18 + u * 0.81) * Math.sin(wave - u * 7) - turn * u * 1.85,
          1.36 - 0.67 * u + 0.21 * Math.cos(wave - u * 8),
          1.21 - 3.78 * u,
        );
    });
    body.update();
    head.position.copy(body.path.points[0]);
    head.rotation.set(
      0.04 * Math.sin(wave),
      preview ? -0.99 : 0.21 * Math.sin(wave + 0.7),
      0.06 * Math.cos(wave),
    );
    pearl.position
      .set(0, -0.43, 1.25)
      .applyEuler(head.rotation)
      .add(head.position);
    const path = body.path;
    tail.position.copy(path.points[10]);
    path.getTangent(0.99, dir);
    tail.rotation.y = Math.atan2(-dir.x, -dir.z);
    limbs.forEach((leg, i) => {
      path.getPoint(i < 2 ? 0.16 : 0.614, leg.position);
      leg.rotation.y = preview ? -0.85 : 0;
      leg.rotation.x = 0.26 * Math.cos(wave + i * 2);
    });
    for (let i = 0; i < fin.count; i++) {
      const u = (i + 1) / 25;
      path.getPoint(u, matrix.position);
      const r = 1 - u * 0.8;
      matrix.position.y += 0.39 * r;
      matrix.rotation.set(-0.61, 0, preview ? -0.55 : 0);
      matrix.scale.set(0.085 * r, 0.34 * r, 0.16 * r);
      matrix.updateMatrix();
      fin.setMatrixAt(i, matrix.matrix);
    }
    fin.instanceMatrix.needsUpdate = true;
    stars.forEach((star, i) => {
      const u = (i + 0.5) / 16,
        a = wave * 0.6 + i * 2.4;
      path.getPoint(u, star.position);
      star.position.x += 0.51 * Math.sin(a);
      star.position.y += 0.52 * Math.cos(a);
      star.position.z += 0.27;
      star.scale.setScalar(
        0.04 + (active ? 0.94 : 0.62) * Math.max(0, Math.cos(a * 1.8)) ** 4,
      );
    });
    coils.forEach(({ mesh, path: helix, update }, j) => {
      mesh.visible = active;
      mesh.frustumCulled = false;
      if (!active) return;
      helix.points.forEach((p, i) => {
        const u = i / 10,
          a = wave * 1.26 - 10 * u + j * Math.PI;
        path.getPoint(u, pos);
        p.copy(pos);
        p.x += 0.71 * Math.cos(a);
        p.y += 0.53 * Math.sin(a);
      });
      update();
    });
  }
  animate(0, false);
  return animate;
}
