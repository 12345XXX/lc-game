// East and south in metres from 116.445 E, 39.975 N. OSM contributors, ODbL.
const turns = [
  [-551, 715, 0],
  [-315, 418, 57],
  // Closed race extension south of the station. Two switchbacks and an S.
  [125, 845, 58],
  [125, 1000, 56],
  [-132, 1000, 48],
  [-132, 898, 46],
  [0, 898, 48],
  [0, 768, 56],
  [-140, 789, 42],
  [-232, 902, 45],
  [-350, 894, 38],
  [-418, 823, 39],
  [-578, 844, 54],
  [-584, 770, 17],
  [-568, 736, 10],
];
const layouts = [
  {
    name: "太阳宫街赛",
    level: "进阶",
    hint: "滨河连续回头弯，入弯前松油",
    turns,
  },
  {
    name: "海风湾",
    level: "入门",
    hint: "宽缓海湾，长直道留给氮气",
    turns: [
      [0, 0, 0],
      [174, 0, 75],
      [250, 132, 62],
      [136, 238, 75],
      [-172, 238, 74],
      [-241, 90, 61],
      [-140, 0, 52],
    ],
  },
  {
    name: "赤岩峡谷",
    level: "进阶",
    hint: "峡谷双发夹，提前收油反打",
    turns: [
      [0, 0, 0],
      [190, 0, 55],
      [190, 115, 51],
      [-42, 115, 44],
      [-42, 214, 43],
      [165, 214, 44],
      [165, 323, 53],
      [-180, 323, 65],
      [-242, 125, 61],
      [-137, 0, 55],
    ],
  },
  {
    name: "霓虹港",
    level: "挑战",
    hint: "码头连续折线，别在弯中开瓶",
    turns: [
      [0, 0, 0],
      [145, 0, 48],
      [231, 86, 42],
      [121, 187, 43],
      [237, 298, 43],
      [141, 401, 44],
      [0, 285, 44],
      [-131, 402, 46],
      [-248, 270, 44],
      [-132, 152, 46],
      [-218, 0, 55],
    ],
  },
  {
    name: "天坛春晓",
    level: "入门",
    hint: "祈年殿外圈，缓弯练习漂移",
    turns: [
      [0, 0, 0],
      [154, 0, 66],
      [262, 108, 70],
      [262, 291, 72],
      [76, 397, 74],
      [-149, 345, 64],
      [-244, 237, 59],
      [-244, 0, 79],
    ],
  },
  {
    name: "奥森竞速",
    level: "进阶",
    hint: "鸟巢与水立方之间，留意反向弯",
    turns: [
      [0, 0, 0],
      [190, 0, 65],
      [303, 102, 57],
      [210, 200, 50],
      [279, 350, 52],
      [14, 350, 49],
      [14, 220, 52],
      [-132, 220, 52],
      [-214, 115, 48],
      [-130, 0, 55],
    ],
  },
  {
    name: "钟鼓楼夜巷",
    level: "挑战",
    hint: "鼓楼前反向折返，短漂及时回正",
    turns: [
      [0, 0, 0],
      [175, 0, 46],
      [175, 104, 43],
      [74, 104, 41],
      [74, 206, 43],
      [223, 206, 51],
      [223, 335, 60],
      [-165, 335, 56],
      [-165, 234, 40],
      [-72, 234, 38],
      [-72, 142, 41],
      [-206, 142, 47],
      [-206, 0, 54],
    ],
  },
];

function build(
  { name, level, hint, turns }: (typeof layouts)[number],
  id: number,
) {
  const lerp = (a: number[], b: number[], t: number) =>
    a.map((x, i) => x + (b[i] - x) * t);
  function toward(a: number[], b: number[]) {
    return lerp(a, b, a[2] / Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  // Adjacent corner cutbacks must leave a forward segment between the curves.
  for (let i = 0; i < turns.length; i++) {
    const [x, z, r] = turns[i],
      [u, v, q] = turns[(i + 1) % turns.length];
    if (r + q >= Math.hypot(x - u, z - v))
      throw new Error("Overlapping turns at " + i);
  }
  const path: number[][] = [];
  turns.forEach((p, i) => {
    const a = toward(p, turns[(i + turns.length - 1) % turns.length]),
      b = toward(p, turns[(i + 1) % turns.length]);
    for (let j = 0; j <= p[2]; j++) {
      const t = j / (p[2] || 1);
      path.push(lerp(lerp(a, p, t), lerp(p, b, t), t));
    }
  });
  let length = 0;
  const segments = path.map(([x, z], i) => {
    const [u, v] = path[(i + 1) % path.length],
      size = Math.hypot(u - x, v - z),
      start = length;
    length += size;
    return { x, z, start, size, angle: Math.atan2(v - z, u - x) };
  });
  const L = length,
    finish = 3 * L;
  function center(d: number) {
    const s = ((d % L) + L) % L;
    let lo = 0,
      hi = segments.length;
    while (lo + 1 < hi) {
      const mid = (lo + hi) >> 1;
      if (segments[mid].start <= s) lo = mid;
      else hi = mid;
    }
    const { x, z, start, angle } = segments[lo];
    return {
      x: x + Math.cos(angle) * (s - start),
      z: z + Math.sin(angle) * (s - start),
    };
  }
  function heading(d: number, span = 1.6) {
    const a = center(d - span),
      b = center(d + span);
    return Math.atan2(b.z - a.z, b.x - a.x);
  }
  function point(d: number, lane = 0) {
    const { x, z } = center(d),
      angle = heading(d);
    return {
      x: x - lane * Math.sin(angle),
      z: z + lane * Math.cos(angle),
      angle,
    };
  }
  const corners = turns.slice(1).map(([x, z], i) => {
    let best = Infinity,
      d = 0;
    for (const seg of segments) {
      const dist = Math.hypot(seg.x - x, seg.z - z);
      if (dist < best) {
        d = seg.start;
        best = dist;
      }
    }
    const a = heading(d - 24),
      b = heading(d + 24);
    return { d, dir: Math.sign(Math.sin(b - a)), index: i + 1 };
  });

  const xs = path.map((p) => p[0]),
    zs = path.map((p) => p[1]);
  const minX = Math.min(...xs),
    minZ = Math.min(...zs),
    width = Math.max(...xs) - minX,
    height = Math.max(...zs) - minZ;
  const scale = Math.min(172 / width, 134 / height);
  function dot(d: number): [number, number] {
    const p = point(d);
    return [
      103 + (p.x - minX - width / 2) * scale,
      80 + (p.z - minZ - height / 2) * scale,
    ];
  }
  const cut = id === 0 ? null : corners[0];
  return {
    id,
    name,
    level,
    hint,
    L,
    finish,
    heading,
    point,
    corners,
    dot,
    cut,
  };
}
export const tracks = layouts.map(build);
export type Track = (typeof tracks)[number];
export const trackIndex = (id: unknown) =>
  typeof id === "number" &&
  Number.isInteger(id) &&
  id >= 0 &&
  id < tracks.length
    ? id
    : 0;
