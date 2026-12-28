import { hall } from "./hall.ts";
import { daylight } from "./daylight.ts";
import { residential } from "./frontage.ts";
import { verge } from "./verge.ts";
import { pavement } from "./road.ts";
import * as T from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { district } from "../district.ts";
import { point } from "../race.ts";
import { paint, label } from "../model.ts";
import blocks from "../blocks.json";
import { covers, Match } from "./game.ts";

const dark = 0x162536,
  cyan = 0x38ffe5,
  orange = 0xff5024,
  white = 0xe4eaed;
export function arena(renderer: T.WebGLRenderer) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(72, 1, 0.035, 440);
  scene.add(cam);
  const disposeDaylight = daylight(scene);
  const cube = new T.BoxGeometry(),
    round = new RoundedBoxGeometry(1, 1, 1, 2, 0.16),
    sphere = new T.IcosahedronGeometry(1, 1);
  const batches = new Map<
    string,
    { geo: T.BufferGeometry; color: any; matrices: T.Matrix4[] }
  >();
  function box(x, y, z, w, h, d, color, a = 0, geo: T.BufferGeometry = cube) {
    const key = geo.id + ":" + (color.uuid || color);
    if (!batches.has(key)) batches.set(key, { geo, color, matrices: [] });
    const matrix = new T.Matrix4()
      .makeRotationY(-a)
      .scale(new T.Vector3(w, h, d))
      .setPosition(x, y, z);
    batches.get(key).matrices.push(matrix);
  }
  const origin = point(85, 0),
    c = Math.cos(origin.angle),
    s = Math.sin(origin.angle);
  function world(x, y, z, w, h, d, color, a = 0, geo?) {
    const u = (x - origin.x) * c + (z - origin.z) * s,
      v = (z - origin.z) * c - (x - origin.x) * s;
    if (
      v > 30 &&
      v < 35.5 &&
      Math.abs(u) < 5.5 &&
      (y < 6 || (w > 70 && y === 32.5))
    )
      return;
    if (
      Math.abs(u) < 330 &&
      Math.abs(v) < 130 &&
      !(Math.abs(u) < 30 && Math.abs(v) < 18 && y > 0)
    )
      box(u, y, v, w, h, d, color, a - origin.angle, geo);
  }
  function road(t, l, y, w, h, d, color, geo?) {
    const p = point(t, l);
    world(p.x, y, p.z, w, h, d, color, p.angle, geo);
  }
  const front = district(world, road, () => {});
  for (const [name, pts] of blocks)
    if (name === "冠捷大厦" || name === "凯德MALL" || name === "太阳宫广场")
      front(
        name,
        pts,
        name === "冠捷大厦" ? 65 : name === "凯德MALL" ? 27 : 17,
      );
  let seed = 132;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const flats = paint(512, 512, (g) => {
    g.fillStyle = "#bba797";
    g.fillRect(0, 0, 512, 512);
    for (let y = 0; y < 512; y += 32)
      for (let x = 0; x < 512; x += 32) {
        g.fillStyle = rand() > 0.55 ? "#374656" : "#637a8a";
        g.fillRect(x + 4, y + 4, 21, 20);
        g.fillStyle = "#ddd3c5";
        g.fillRect(x + 12, y + 4, 2, 20);
        g.fillRect(x, y + 26, 32, 3);
      }
  });
  const glazing = paint(512, 512, (g) => {
    const glass = g.createLinearGradient(0, 0, 0, 512);
    glass.addColorStop(0, "#89a4bf");
    glass.addColorStop(1, "#253349");
    g.fillStyle = glass;
    g.fillRect(0, 0, 512, 512);
    for (let x = 0; x < 512; x += 16)
      for (let y = 0; y < 512; y += 32) {
        g.fillStyle = x % 64 === 0 ? "#c8c4bb" : "#a6bacc33";
        g.fillRect(x, y, 2, 32);
        g.fillRect(x, y, 16, 1);
        g.fillStyle = (x * y) % 7 === 3 ? "#12162255" : "#adc0d416";
        g.fillRect(x + 2, y + 1, 14, 31);
      }
  });
  for (let i = -7; i <= 8; i++) {
    const h = 38 + rand() * 42;
    if (Math.abs(i) > 1)
      box(i * 29, h / 2, 78, 25, h, 22, i % 3 ? flats : glazing);
    for (const side of [-1, 1]) {
      const x = i * 29 + 13,
        z = side * (113 + 12 * Math.cos(i)),
        height = 40 + 24 * Math.sin(i);
      box(x, height / 2, z, 33, height, 21, glazing);
      box(x, height + 1, z, 14, 2, 11, 0x8d949c);
    }
  }
  hall(box);
  residential(box, rand);
  verge(box, rand);
  pavement(box, rand);
  box(0, -0.3, 0, 820, 0.4, 700, 0xada99e);
  const cabin = new T.BoxGeometry();
  const vertices = cabin.attributes.position;
  for (let j = 0; j < vertices.count; j++)
    if (vertices.getY(j) > 0) {
      vertices.setX(j, vertices.getX(j) * 0.68 + 0.07);
      vertices.setZ(j, vertices.getZ(j) * 0.84);
    }
  cabin.computeVertexNormals();
  const autoGlass = paint(128, 64, (g) => {
    const sky = g.createLinearGradient(0, 0, 0, 64);
    sky.addColorStop(0, "#95b1c6");
    sky.addColorStop(0.42, "#465467");
    sky.addColorStop(0.5, "#29313a");
    sky.addColorStop(1, "#121e26");
    g.fillStyle = sky;
    g.fillRect(0, 0, 128, 64);
    g.fillStyle = "#142029";
    g.fillRect(64, 0, 5, 64);
    g.fillRect(106, 0, 3, 64);
  });
  const tire = new T.CylinderGeometry(1, 1, 1, 16).rotateX(Math.PI / 2);
  const contact = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: paint(128, 128, (g) => {
      const gradient = g.createRadialGradient(64, 64, 10, 64, 64, 64);
      gradient.addColorStop(0, "#061123a8");
      gradient.addColorStop(1, "#06112300");
      g.fillStyle = gradient;
      g.fillRect(0, 0, 128, 128);
    }),
  });
  const floor = new T.PlaneGeometry().rotateX(-Math.PI / 2);
  for (const side of [-1, 1]) {
    for (let i = -5; i <= 5; i++) {
      const h = 25 + rand() * 58;
      const center = side * (172 + rand() * 72),
        z = i * 28;
      const height = i === 0 ? 18 : h;
      box(center, height / 2, z, 22, height, 24, i % 3 === 0 ? glazing : flats);
      box(center, height + 1, z, 17, 2, 14, 0x8e8985);
      for (let j = -1; j <= 1; j++) {
        box(
          center - side * 11,
          height * 0.46,
          z + j * 7,
          2,
          height * 0.92,
          1.6,
          0xa59689,
        );
        box(center - side * 10, height + 2, z + j * 7, 1, 4, 1, 0xe2d6c9);
      }
      box(center - side * 10, height + 4, z, 2, 0.75, 17, 0xe2d6c9);
      box(side * 258, h * 0.38, i * 28 + 10, 26, h * 0.76, 34, glazing);
    }
    box(0, -0.052, side * 24, 245, 0.06, 8, 0x68696d);
    for (let i = -80; i < 100; i += 3)
      box(i, -0.016, side * 24, 0.085, 0.01, 5.6, white);

    box(50, 0, 0.15 * side, 380, 0.012, 0.09, 0xffc850);
    box(50, 0, side * 11, 380, 0.012, 0.16, white);
    box(50, 0.07, side * 19, 380, 0.16, 0.3, 0xcccac6);
    for (let i = -90; i < 224; i += 6)
      for (const z of [3.6, 7.2, 15])
        box(i, 0, side * z, 3, 0.01, 0.13, 0xdadbd6);
    for (let i = -11; i <= 11; i++)
      box(side * 34, 0.004, i * 1.52, 4, 0.012, 0.68, white);
    // Keep traffic and signal poles outside the playable rectangle.
    for (const distance of [49, 112]) {
      const x = side * distance;
      box(x, 3.43, side * 12, 0.22, 6.86, 0.22, 0x717b82);
      box(x, 6.76, side * 8, 0.16, 0.19, 8.1, 0x717b82);
      box(x, 6.25, side * 5, 0.23, 1.24, 0.47, 0x1b2225);
      for (let lamp = 0; lamp < 3; lamp++)
        box(
          x - side * 0.14,
          6.64 - lamp * 0.38,
          side * 5,
          0.064,
          0.142,
          0.142,
          lamp === 0 ? 0xff3720 : 0x393b3d,
          0,
          sphere,
        );
    }
    for (let i = -90; i < 160; i += 9) {
      const z = side * 21;
      if (i % 27 === 0 && !(side === 1 && i === 0)) {
        box(i + 2, 4, z, 0.14, 8, 0.14, 0x61717b);
        for (const k of [-1, 1]) {
          box(i + 2 + k * 0.77, 8, z, 1.65, 0.12, 0.18, 0x596777);
          box(i + 2 + k * 1.47, 8, z, 0.65, 0.24, 0.53, white);
          for (let j = 0; j < 3; j++) {
            box(
              i + 2 + k * 0.62,
              5 - j * 0.73,
              z,
              0.36,
              0.26,
              0.34,
              0xcd2418,
              0,
              sphere,
            );
            box(
              i + 2 + k * 0.62,
              4.65 - j * 0.73,
              z,
              0.06,
              0.2,
              0.06,
              0xffb021,
            );
          }
        }
      }
      if (i % 27 !== 0 && !(side === 1 && Math.abs(i) < 8)) {
        const col = [0x293844, 0xe9e6e1, 0x798e9d][Math.floor(rand() * 3)];
        box(i, 0.002, side * 24, 7, 1, 3.5, contact, 0, floor);
        box(i, 0.56, side * 24, 4.7, 0.84, 1.95, col, 0, round);
        box(i, 1.16, side * 24, 3.45, 0.73, 1.84, autoGlass, 0, cabin);
        box(i + 0.24, 1.53, side * 24, 2.4, 0.085, 1.61, col);
        box(i - 0.91, 1.02, side * 22.99, 0.22, 0.14, 0.26, col, 0, round);
        box(i - 2.35, 0.53, side * 24, 0.055, 0.3, 0.92, 0x242730);
        for (const f of [-1, 1])
          box(i + f * 2.38, 0.52, side * 24, 0.06, 0.17, 0.48, 0x365986);
        for (const k of [-1, 1]) {
          box(i + k * 1.48, 0.37, side * 24, 0.37, 0.37, 2, 0x181b20, 0, tire);
          box(
            i + k * 1.48,
            0.37,
            side * 24,
            0.21,
            0.21,
            2.03,
            0x8f98a3,
            0,
            tire,
          );
          box(
            i + k * 2.2,
            0.76,
            side * 24,
            0.28,
            0.17,
            1.97,
            k > 0 ? 0xe63920 : 0xf6f8e6,
          );
          box(i + k * 0.43, 0.79, side * 23.02, 0.22, 0.052, 0.04, 0xb8bac1);
        }
        box(i, 1.17, side * 24, 0.08, 0.62, 1.68, col);
      }
    }
  }
  // The side of the black pylon carries a white arrow above the planting.
  const arrow = paint(384, 512, (g) => {
    g.fillStyle = "#21242a";
    g.fillRect(0, 0, 384, 512);
    g.fillStyle = "#eeeae1";
    g.font = "bold 156px sans-serif";
    g.fillText("→", 100, 314);
  });
  box(-27.86, 3.5, 19.55, 0.045, 2, 0.8, arrow, Math.PI);
  const sign = paint(180, 900, (g) => {
    g.fillStyle = "#18202a";
    g.fillRect(0, 0, 180, 900);
    g.fillStyle = "white";
    g.font = "116px serif";
    [..."冠捷大厦"].forEach((t, i) => g.fillText(t, 32, 154 + i * 180));
  });
  box(-27, 4, 19.55, 1.68, 8, 0.8, dark);
  box(-27, 4, 19.12, 1.62, 7.98, 0.06, sign);
  box(-13, 6, 18.5, 7.2, 1.5, 0.15, label("太阳宫中路", "#125296"));
  for (const k of [-1, 1]) box(-13 + k * 3, 3, 18.5, 0.1, 6, 0.1, dark);
  for (let i = -88; i < 180; i++)
    if (Math.abs(i) > 40) {
      box(i, 0.55, 0, 0.06, 1.1, 0.06, white);
      for (let j = 1; j < 5; j++)
        box(i + 0.2 * j, 0.54, 0, 0.022, 0.86, 0.026, white);
      box(i, 0.12, 0, 0.23, 0.24, 0.33, 0x555c63);
      for (const y of [0.14, 1]) box(i, y, 0, 1, 0.07, 0.07, white);
    }
  const glow = new T.MeshBasicMaterial({ color: cyan });
  for (const k of [-1, 1]) {
    box(0, 0.045, k * 17, 58, 0.09, 0.17, glow);
    box(k * 29, 0.045, 0, 0.17, 0.09, 34, glow);
    for (let i = -28; i <= 28; i += 4)
      if (k < 0 || i !== 0) box(i, 0.35, k * 17, 0.14, 0.7, 0.14, glow);
    for (let i = -16; i <= 16; i += 4)
      box(k * 29, 0.35, i, 0.14, 0.7, 0.14, glow);
  }
  const shade = new T.MeshBasicMaterial({
    color: 0x111625,
    transparent: true,
    opacity: 0.32,
    depthWrite: false,
  });
  for (const [i, b] of covers.entries()) {
    const { x, z } = b.getCenter(new T.Vector3()),
      { x: w, z: d } = b.getSize(new T.Vector3());
    box(x, 1.225, z, w, 2.45, d, dark, 0, round);
    box(x, 0.02, z, w + 2, 1, d + 2, contact, 0, floor);
    for (const y of [0.29, 2.17]) box(x, y, z, w + 0.02, 0.064, d + 0.02, glow);
    for (const k of [-1, 1]) {
      for (const l of [-1, 1])
        box(
          x + k * (w / 2 - 0.2),
          1.23,
          z + l * (d / 2 - 0.2),
          0.42,
          2.44,
          0.42,
          0x7794a3,
          0,
          round,
        );
      box(x, 1.24, z + (k * d) / 2, w - 0.95, 1.54, 0.04, 0x304359);
      box(
        x,
        1.24,
        z + k * (d / 2 + 0.04),
        Math.min(w - 1, 2.7),
        0.65,
        0.05,
        label("PULSE   /   0" + (i + 1), "#25374e", "#8affed"),
      );
    }
  }
  for (const { geo, color, matrices } of batches.values()) {
    const mat = color.isMaterial
      ? color
      : new T.MeshLambertMaterial(color.isTexture ? { map: color } : { color });
    const mesh = new T.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.receiveShadow = !mat.isMeshBasicMaterial;
    mesh.castShadow =
      mesh.receiveShadow &&
      matrices.some(
        (m) =>
          m.elements[13] > 0.22 &&
          Math.abs(m.elements[12]) < 88 &&
          Math.abs(m.elements[14]) < 46 &&
          m.elements[5] < 16,
      );
    scene.add(mesh);
  }
  function part(
    parent,
    x,
    y,
    z,
    w,
    h,
    d,
    color,
    geo: T.BufferGeometry = round,
  ) {
    const mesh = new T.Mesh(
      geo,
      color.isMaterial
        ? color
        : new T.MeshStandardMaterial({
            color,
            metalness: 0.24,
            roughness: 0.48,
          }),
    );
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }
  const hot = new T.MeshBasicMaterial({ color: 0xff4315 });
  const drones = Array.from({ length: 4 }, () => {
    const body = new T.Group();
    scene.add(body);
    const head = part(body, 0, 0.23, 0, 1.04, 0.73, 0.86, orange);
    part(body, 0, 0.23, 0.36, 0.95, 0.46, 0.22, dark);
    part(body, 0, 0.24, 0.48, 0.64, 0.1, 0.04, hot);
    part(body, 0, -0.38, 0, 0.72, 0.47, 0.6, dark);
    part(body, 0, -0.33, 0.31, 0.44, 0.26, 0.08, hot);
    for (const k of [-1, 1]) {
      part(body, k * 0.57, -0.22, 0, 0.26, 0.64, 0.45, white);
      part(body, k * 0.57, -0.56, 0, 0.22, 0.14, 0.34, hot);
    }
    const ring = part(
      body,
      0,
      0.01,
      0,
      1,
      1,
      1,
      hot,
      new T.TorusGeometry(0.9, 0.025, 6, 36),
    );
    ring.rotation.x = 1.28;
    const shadow = part(scene, 0, 0.025, 0, 0.87, 0.005, 0.67, shade, sphere);
    return { body, head, shadow };
  });
  const allies = Array.from({ length: 4 }, (_, slot) => {
    const body = new T.Group();
    scene.add(body);
    part(body, 0, 1.53, 0, 0.67, 0.46, 0.54, white);
    part(body, 0, 1.53, -0.25, 0.61, 0.22, 0.08, glow);
    part(body, 0, 0.94, 0, 0.62, 0.68, 0.47, dark);
    part(body, 0, 0.94, 0.24, 0.48, 0.44, 0.08, glow);
    for (const k of [-1, 1]) {
      part(body, k * 0.38, 1.16, -0.19, 0.19, 0.28, 0.66, white);
      part(body, k * 0.18, 0.39, 0, 0.23, 0.52, 0.28, white);
    }
    const tag = part(
      body,
      0,
      2.14,
      0,
      1.35,
      0.31,
      1,
      new T.MeshBasicMaterial({
        map: label("队友  0" + (slot + 1), "#104255", "#77ffec"),
      }),
      new T.PlaneGeometry(),
    );
    return { body, tag };
  });
  const gun = new T.Group();
  cam.add(gun);
  gun.scale.setScalar(0.46);
  part(gun, 0, 0, 0, 0.156, 0.17, 0.44, dark);
  part(gun, 0, 0.05, -0.07, 0.164, 0.084, 0.32, white);
  part(gun, 0, 0.1, -0.08, 0.04, 0.017, 0.28, glow);
  part(gun, 0, 0, -0.26, 0.12, 0.12, 0.18, dark);
  part(gun, 0, 0, -0.29, 0.126, 0.13, 0.04, glow);
  part(gun, 0, 0, 0.22, 0.13, 0.12, 0.02, 0x304359);
  for (let i = 0; i < 4; i++)
    part(gun, -0.044 + i * 0.029, 0.01, 0.234, 0.016, 0.056, 0.01, glow);
  for (const k of [-1, 1])
    part(gun, k * 0.083, -0.018, -0.02, 0.024, 0.05, 0.32, orange);
  const beams = Array.from({ length: 6 }, () => ({
    mesh: part(scene, 0, 0, 0, 1, 1, 1, glow, cube),
    ttl: 0,
  }));
  let index = 0,
    kick = 0;
  return {
    beam(type: string, a: T.Vector3, b: T.Vector3, remote = false) {
      const enemy = type === "damage";
      if (!enemy && !remote) {
        kick = 0.08;
        a = gun.localToWorld(new T.Vector3(0, 0, -0.35));
      } else if (enemy) b = b.clone().lerp(a, 0.1);
      const beam = beams[index++ % beams.length];
      beam.ttl = 0.095;
      const m = beam.mesh;
      m.material = enemy ? hot : glow;
      m.position.lerpVectors(a, b, 0.5);
      m.scale.set(0.03, 0.03, a.distanceTo(b));
      m.lookAt(b);
    },
    draw(m: Match, dt: number, menu: boolean, team: Match[] = []) {
      cam.aspect = innerWidth / innerHeight;
      cam.updateProjectionMatrix();
      const eye = new T.Vector3(m.player.x, 1.55, m.player.z);
      cam.position.lerp(
        eye,
        team.length && cam.position.distanceTo(eye) < 2
          ? 1 - Math.exp(-dt * 36)
          : 1,
      );
      cam.rotation.set(m.pitch, m.yaw, 0, "YXZ");
      if (menu) {
        cam.position.set(-39, 3, -17);
        cam.lookAt(2, 20, 32);
      }
      allies.forEach(({ body, tag }, slot) => {
        const mate = team.find((t) => t.slot === slot && slot !== m.slot);
        body.visible =
          !!mate &&
          !menu &&
          Math.hypot(mate.player.x - m.player.x, mate.player.z - m.player.z) >
            0.65;
        if (!mate) return;
        const dest = new T.Vector3(mate.player.x, 0, mate.player.z);
        body.position.lerp(
          dest,
          body.position.distanceTo(dest) > 4 ? 1 : 1 - Math.exp(-dt * 24),
        );
        body.rotation.y = mate.yaw;
        tag.lookAt(cam.position);
      });
      gun.visible = !menu;
      kick = Math.max(0, kick - dt);
      gun.position.set(
        0.144,
        -0.142 - 0.064 * Math.sin((Math.PI * m.reload) / 1.15),
        -0.3 + kick * 0.4,
      );
      gun.rotation.set(kick, 0.17, -m.reload * 0.36);
      for (const beam of beams) beam.mesh.visible = (beam.ttl -= dt) > 0;
      drones.forEach(({ body, head, shadow }, i) => {
        const b = m.bots[i];
        body.visible = shadow.visible = !b.wait;
        const dest = new T.Vector3(
          b.x,
          1.55 + 0.09 * Math.sin(4 * m.time + i),
          b.z,
        );
        body.position.lerp(
          dest,
          team.length && body.position.distanceTo(dest) < 2
            ? 1 - Math.exp(-dt * 32)
            : 1,
        );
        shadow.position.set(body.position.x, 0.025, body.position.z);
        body.lookAt(m.player.x, 1.55, m.player.z);
        head.material.emissive.setHex(b.flash ? 0xffefcc : 0);
      });
      renderer.render(scene, cam);
    },
    dispose() {
      disposeDaylight();
      const items = new Set<{ dispose: () => void }>();
      scene.traverse((o) => {
        if (o instanceof T.Mesh) {
          items.add(o.geometry);
          items.add(o.material);
          if (o.material.map) items.add(o.material.map);
          if (o instanceof T.InstancedMesh) items.add(o);
        }
      });
      items.forEach((o) => o.dispose());
    },
  };
}
