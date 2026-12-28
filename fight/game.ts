// 60 ticks per second. Coordinates are logical stage pixels, y is height above the floor.
export const roster = [
  [
    "岑星",
    "航天创业者",
    "远程控场",
    "ORBIT",
    "#ff7439",
    "#ffe3ad",
    "舱门压肘",
    "微型助推器",
    "逆推点火",
    "发射架升空",
    "二级入轨",
    "火箭升空后锁定落点，警示圈出现后立即撤离。",
  ],
  [
    "乔野",
    "维修技师",
    "贴身抢攻",
    "RATCHET",
    "#f5c436",
    "#fff3a8",
    "扳手敲击",
    "气动连拳",
    "滑板铲",
    "举升机",
    "整车拆解",
    "向前冲锋后连续重击。拉开距离，等最后一击落空。",
  ],
  [
    "白澜",
    "无人机飞手",
    "空域封锁",
    "SWARM",
    "#42dced",
    "#c5ffff",
    "螺旋踢",
    "巡航",
    "返航",
    "紧急爬升",
    "蜂群航线",
    "三波无人机交替突袭，连续格挡或翻滚穿过。",
  ],
  [
    "石桥",
    "救援队长",
    "近身投技",
    "ANCHOR",
    "#fd525c",
    "#ffd085",
    "破门肩",
    "液压钳",
    "锚定",
    "抛绳",
    "重载吊臂",
    "短距离抓取后摔落，不可格挡。起跳或后撤躲开。",
  ],
  [
    "夏禾",
    "跑酷摄影师",
    "高速换边",
    "SHUTTER",
    "#98e448",
    "#eeff99",
    "跨栏踢",
    "跟拍",
    "倒带",
    "蹬墙",
    "长镜头",
    "穿过对手再反向飞踢，换边后及时改变防御方向。",
  ],
  [
    "钟律",
    "声学工程师",
    "防守反击",
    "ECHO",
    "#ad83ff",
    "#fad0ff",
    "节拍掌",
    "低频波",
    "降噪",
    "啸叫",
    "共振场",
    "身边爆发三次音浪，退到波纹之外或持续格挡。",
  ],
  [
    "凌汐",
    "AI 架构师",
    "镜像追击",
    "NEURAL",
    "#39e0b6",
    "#baffef",
    "向量切割",
    "光标飞刃",
    "虚拟替身",
    "数据上行",
    "并行世界",
    "两道数字分身延迟突进，第一击后仍需保持防御。",
  ],
  [
    "熊焰",
    "夜市主厨",
    "火焰压制",
    "WOK",
    "#ff9137",
    "#fff0cb",
    "颠勺",
    "爆炒",
    "泼油",
    "挑锅",
    "猛火开席",
    "三道锅焰沿地面向前翻涌，跳过火线再反击。",
  ],
  [
    "陆衡",
    "量化交易员",
    "定点伏击",
    "TICKER",
    "#fa649c",
    "#ffe6ec",
    "合约拍击",
    "飞单",
    "止损",
    "跳空高开",
    "涨停熔断",
    "地面标出三根 K 线，依次拔地而起，横移离开标记区。",
  ],
].map(([name, job, style, tag, color, light, ...rest]) => ({
  name,
  job,
  style,
  tag,
  color,
  light,
  moves: rest.slice(0, 5),
  tip: rest[5],
}));
export const normals = [
  "快拳",
  "前踢",
  "重拳",
  "侧踢",
  "短拳",
  "低踢",
  "上挑",
  "扫倒",
  "点拳",
  "膝撞",
  "下砸",
  "飞踢",
];
export const commands = ["→ I", "↓↘→ J", "↓↙← K", "→↓↘ U", "↓↘→ U+I"];
export const codes = [
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "KeyJ",
  "KeyK",
  "KeyU",
  "KeyI",
  "KeyA",
  "KeyS",
  "KeyD",
  "Space",
  "KeyL",
  "KeyO",
  "KeyP",
];
export const [
  LEFT,
  RIGHT,
  UP,
  DOWN,
  J,
  K,
  U,
  I,
  A,
  S,
  D,
  SUPER,
  ROLL,
  THROW,
  SPECIAL,
] = codes.map((_, i) => 1 << i);
export const title = (id: number, m: number) =>
  m === 17
    ? "背投"
    : m === 18
      ? "翻滚"
      : m >= 12
        ? roster[id].moves[m - 12]
        : normals[m] || "";
export function fighter(id: number, side = 0) {
  return {
    id,
    x: side ? 840 : 440,
    y: 0,
    vy: 0,
    dir: side ? -1 : 1,
    hp: 1000,
    energy: 200,
    move: -1,
    t: 0,
    end: 0,
    stun: 0,
    guard: 0,
    down: 0,
    push: 0,
    low: false,
    walk: 0,
    dash: 0,
    prev: 0,
    history: [] as number[],
    buffer: -1,
    ttl: 0,
    contact: false,
    box: null as null | number[],
    hit: false,
    combo: 0,
    comboDamage: 0,
    best: 0,
    inv: 0,
    lock: 0,
    land: 0,
    flash: 0,
    call: "",
    callTime: 0,
  };
}
export type Player = ReturnType<typeof fighter>;
type Effect = {
  owner: number;
  x: number;
  y: number;
  v: number;
  kind: string;
  age: number;
  life: number;
  delay: number;
  damage: number;
  r: number;
  low: boolean;
};
export function match(a: number[], b: number[], training = false) {
  return {
    teams: [a.slice(), b.slice()],
    p: [fighter(a[0]), fighter(b[0], 1)],
    tick: 0,
    time: 3600,
    round: 1,
    pause: training ? 0 : 70,
    ko: false,
    winner: -1,
    freeze: 0,
    fx: [] as Effect[],
    training,
    serial: 0,
    results: [] as { id: number; hp: number; best: number }[][],
    impact: {
      side: 0,
      force: 0,
      damage: 0,
      x: 0,
      y: 0,
      at: -100,
      blocked: false,
    },
  };
}
export type Game = ReturnType<typeof match>;
export function sequence(h: number[], pattern: number[]) {
  let n = pattern.length - 1;
  for (let i = h.length - 1; i >= 0; i--) {
    if (h[i] === pattern[n] && --n < 0) return true;
  }
  return false;
}
function read(p: Player, key: number) {
  const taps = key & ~p.prev,
    dx = (+!!(key & RIGHT) - +!!(key & LEFT)) * p.dir;
  const digit = (key & DOWN ? 2 : key & UP ? 8 : 5) + dx,
    h = p.history;
  if (
    dx &&
    digit === 5 + dx &&
    h.at(-1) === 5 &&
    h.slice(-10).includes(digit) &&
    p.move < 0 &&
    !p.stun &&
    !p.y
  )
    p.dash = dx * 9;
  h.push(digit);
  if (h.length > 15) h.shift();
  p.prev = key;
  const chord = (bits: number) => (key & bits) === bits && !!(taps & bits);
  let m = -1;
  if (taps & SUPER || (chord(U | I) && sequence(h, [2, 3, 6]))) m = 16;
  else if (taps & THROW || (dx > 0 && chord(U | I))) m = 17;
  else if (taps & ROLL || chord(J | K)) m = 18;
  else if (taps & D || (taps & U && sequence(h, [6, 2, 3]))) m = 15;
  else if (taps & A || (taps & J && sequence(h, [2, 3, 6]))) m = 13;
  else if (taps & S || (taps & K && sequence(h, [2, 1, 4]))) m = 14;
  else if (taps & SPECIAL || (dx === 1 && taps & I && !(key & DOWN) && !p.y))
    m = 12;
  else if (taps & (J | K | U | I))
    m =
      (p.y || key & UP ? 8 : key & DOWN ? 4 : 0) +
      (taps & U ? 2 : taps & I ? 3 : taps & K ? 1 : 0);
  if (m >= 0) {
    p.buffer = m;
    p.ttl = 5;
    if (m >= 13 && m <= 16) h.length = 0;
  }
  return taps;
}
// startup, active frames, total frames, damage, reach, height
const data = [
  [4, 3, 15, 46, 125, 148],
  [6, 4, 19, 56, 154, 93],
  [10, 5, 28, 93, 147, 133],
  [12, 6, 32, 103, 181, 110],
  [4, 3, 15, 37, 120, 76],
  [6, 4, 21, 49, 155, 30],
  [8, 6, 29, 86, 131, 178],
  [12, 5, 34, 90, 182, 24],
  [4, 5, 17, 45, 125, 85],
  [5, 7, 20, 54, 123, 67],
  [8, 6, 25, 88, 145, 70],
  [8, 8, 27, 92, 175, 48],
  [15, 5, 33, 104, 160, 122],
  [9, 6, 32, 116, 169, 112],
  [8, 7, 36, 111, 169, 50],
  [7, 10, 40, 125, 145, 155],
  [12, 9, 64, 252, 201, 120],
  [5, 2, 29, 125, 116, 85],
  [0, 0, 25, 0, 0, 0],
];
export const stats = (m: number) => data[m] || data[0];
const clamp = (x: number) => Math.max(64, Math.min(1216, x));
const energy = (p: Player, n: number) =>
  (p.energy = Math.min(300, p.energy + n));
const lowPose = (p: Player) =>
  p.low || (p.move === 14 && p.id === 1) || p.move === 18;
export const height = (p: Player) => (p.down ? 56 : lowPose(p) ? 122 : 218);
export function vulnerable(p: Player) {
  return !p.down && !p.inv && !(p.move === 18 && p.t >= 4 && p.t <= 15);
}
function move(p: Player, taps: number) {
  const k = p.prev,
    dx = Number(!!(k & RIGHT)) - Number(!!(k & LEFT));
  p.walk = 0;
  p.low = false;
  for (const prop of ["inv", "callTime", "flash", "land"] as const)
    if (p[prop]) p[prop]--;
  p.x = clamp(p.x + p.push);
  p.push *= 0.77;
  if (p.y || p.vy) {
    p.vy -= 0.94;
    p.y += p.vy;
    if (p.y <= 0) {
      p.y = p.vy = 0;
      p.land = 4;
      if (p.move >= 8 && p.move < 12) p.move = -1;
    }
  }
  if (p.ttl > 0) p.ttl--;
  else p.buffer = -1;
  if (p.down) {
    if (!--p.down) p.inv = 9;
    return;
  }
  if (p.stun) {
    p.low = p.guard === 2;
    p.stun--;
    return;
  }
  if (p.move >= 0 && p.t >= p.end) {
    p.move = -1;
    p.hit = false;
  }
  if (p.move < 0 && !p.y && taps & UP) {
    p.vy = 20;
    p.y = 1;
  }
  const m = p.buffer,
    old = p.move;
  const cancel =
    p.hit &&
    ((old < 12 && old % 4 < 2 && m < 12 && m % 4 >= 2) ||
      (old < 13 && old % 4 >= 2 && m >= 13 && m <= 15) ||
      (old >= 13 &&
        old <= 15 &&
        m === 16 &&
        !([3, 5].includes(p.id) && old === 14) &&
        !(p.id === 3 && old === 13)));
  const chordFix = old >= 0 && old < 12 && p.t < 3 && m >= 16;
  if (
    m >= 0 &&
    (old < 0 || cancel || chordFix) &&
    Boolean(p.y) === (m >= 8 && m < 12)
  ) {
    if (m === 16 && p.energy < 200) {
      p.call = "需要两格气";
      p.callTime = 24;
      p.buffer = -1;
    } else {
      p.move = m;
      p.end =
        m === 16 ? [82, 62, 66, 59, 57, 63, 66, 65, 76][p.id] : data[m][2];
      p.t = 0;
      p.contact = false;
      p.hit = false;
      p.buffer = -1;
      p.dash = 0;
      if (m === 16) p.energy -= 200;
      if (m >= 12) {
        p.call = title(p.id, m);
        p.callTime = m === 16 ? 55 : 27;
      }
    }
  }
  p.guard = 0;
  if (p.move < 0) {
    p.low = !!(k & DOWN) && !p.y;
    p.guard = !p.y && dx === -p.dir ? (p.low ? 2 : 1) : 0;
    if (!p.low) {
      p.walk = dx;
      p.x = clamp(
        p.x +
          (p.dash
            ? Math.sign(p.dash) * p.dir * 11
            : dx * (p.y ? 5.9 : p.guard ? 3.8 : 6.3)),
      );
    }
    p.dash -= Math.sign(p.dash);
  } else {
    p.t++;
    p.low = p.move >= 4 && p.move <= 7;
  }
}
function effect(
  g: Game,
  i: number,
  kind: string,
  x: number,
  y: number,
  damage = 0,
  v = 0,
  life = 14,
  r = 26,
  delay = 0,
  low = false,
) {
  g.fx.push({ owner: i, kind, x, y, damage, v, life, r, age: 0, delay, low });
}
function strike(
  g: Game,
  i: number,
  x: number,
  y: number,
  amount: number,
  level = "mid",
  direct = true,
  knock = false,
  superMove = g.p[i].move === 16,
) {
  const p = g.p[i],
    q = g.p[1 - i];
  if (!vulnerable(q) || !amount) return false;
  if (level === "throw" && q.y) return false;
  if (direct && q.move === 14 && q.t >= 3 && q.t <= 20 && level !== "throw") {
    if (q.id === 5) {
      q.move = -1;
      q.call = "精准反击";
      q.callTime = 25;
      return strike(g, 1 - i, p.x, 125, 164, "mid", false, true);
    }
    if (q.id === 3) {
      q.hit = true;
      energy(q, 32);
      effect(g, i, "block", x, y);
      return true;
    }
  }
  const block =
    q.guard &&
    !q.y &&
    level !== "throw" &&
    (level === "low" ? q.guard === 2 : level === "high" ? q.guard === 1 : true);
  const dmg = block
    ? amount >= 110 || !direct
      ? Math.min(15, Math.ceil(amount * 0.09))
      : 0
    : Math.max(1, Math.round(amount * Math.max(0.65, 1 - p.combo * 0.06)));
  q.hp = Math.max(0, q.hp - dmg);
  q.dash = 0;
  q.stun = block ? 9 : amount >= 80 ? 22 : 16;
  q.flash = block ? 0 : 6;
  const chainHit = p.combo > 0 && superMove;
  const force = block ? 0 : knock || amount >= 150 ? 3 : amount >= 80 ? 2 : 1;
  const direction = q.x >= p.x ? 1 : -1;
  q.push =
    direction *
    (block
      ? 4
      : knock
        ? 19
        : chainHit
          ? 3
          : force === 2
            ? 7
            : force === 3
              ? 9
              : 2.6);
  if (direct && (q.x <= 65 || q.x >= 1215))
    p.push = -direction * (block ? 5 : knock ? 8 : 2);
  g.impact = {
    side: i,
    force,
    damage: dmg,
    x,
    y,
    at: g.tick,
    blocked: !!block,
  };
  if (!block) {
    q.move = -1;
    q.hit = false;
    q.guard = 0;
    q.callTime = 0;
    if (knock || !q.hp) {
      q.down = 34;
      q.stun = 0;
      q.y = q.vy = 0;
    }
    p.combo++;
    p.comboDamage += dmg;
    p.best = Math.max(p.combo, p.best);
    if (direct) p.hit = true;
  }
  energy(q, block ? 5 : 12);
  if (!superMove) energy(p, block ? 6 : amount > 75 ? 30 : 19);
  // Don't accumulate full heavy hit stops on each beat of a flurry.
  const hold = chainHit && !knock ? 2 : [2, 3, 5, 8][force];
  g.freeze = Math.max(g.freeze, hold);
  g.serial++;
  effect(
    g,
    i,
    block ? "block" : "spark",
    x,
    y,
    0,
    0,
    force === 3 ? 20 : 13,
    [49, 62, 90, 128][force],
  );
  return true;
}
// A dash, unlike a roll or a cross-up, may not carry a fighter through a grounded opponent.
const bodySpace = 104;
function separate(g: Game) {
  const [a, b] = g.p,
    delta = b.x - a.x;
  if (
    Math.abs(delta) >= bodySpace ||
    Math.abs(a.y - b.y) >= 108 ||
    g.p.some((p) => p.move === 18 || (p.move === 16 && p.id === 4))
  )
    return;
  const mid = Math.max(
    64 + bodySpace / 2,
    Math.min(1216 - bodySpace / 2, (a.x + b.x) / 2),
  );
  a.x = mid - ((delta < 0 ? -1 : 1) * bodySpace) / 2;
  b.x = 2 * mid - a.x;
}
function attack(g: Game, i: number, targetX: number) {
  const p = g.p[i],
    q = g.p[1 - i],
    { id, move: m, t, dir: f } = p;
  p.box = null;
  if (m < 0) return;
  const slide = (d: number) => {
    p.x = clamp(p.x + f * d);
  };
  if (m === 18) {
    if (t < 19) slide(12);
    return;
  }
  const shot = (
    kind: string,
    y: number,
    damage: number,
    v: number,
    life = 80,
    r = 28,
    low = false,
  ) => effect(g, i, kind, p.x + f * 60, y, damage, v * f, life, r, 0, low);
  let [start, len, , dmg, reach, y] = data[m],
    level = [5, 7].includes(m)
      ? "low"
      : m >= 8 && m <= 12
        ? "high"
        : m === 17
          ? "throw"
          : "mid",
    down = m === 7 || m === 17,
    active = t === start || (t > start && t < start + len && !p.contact);
  if (
    m === 17 &&
    t === 5 &&
    q.move === 17 &&
    q.t <= 5 &&
    Math.abs(q.x - p.x) <= 116
  ) {
    p.move = q.move = -1;
    p.push = -f * 10;
    q.push = f * 10;
    p.call = q.call = "拆投";
    p.callTime = q.callTime = 20;
    return;
  }
  if (m < 12 && m >= 8) y += p.y;
  if (m < 8 && t <= start && m % 4 >= 2) slide(2);
  if (m === 12 && t <= start) slide(id === 3 ? 7 : id === 4 ? 9 : 3);
  if (m === 13) {
    if ([0, 2, 5, 6, 8].includes(id)) {
      if (t === 9) {
        if (id === 2) {
          g.fx = g.fx.filter((e) => e.owner !== i || e.kind !== "drone");
          effect(g, i, "drone", clamp(p.x + f * 220), 143, 99, 0, 210, 40);
        } else
          shot(
            ["missile", "", "", "", "", "wave", "blade", "", "card"][id],
            id === 5 ? 35 : 130,
            98,
            id === 8 ? 16 : 12,
            85,
            26,
            id === 5,
          );
      }
      return;
    }
    if (id === 1) {
      active = [7, 13, 19].includes(t);
      dmg = 46;
      if (t <= 19) slide(5);
    }
    if (id === 3) {
      level = "throw";
      reach = 111;
      dmg = 173;
      down = true;
    }
    if (id === 4 && t <= 14) slide(13);
    if (id === 7) {
      reach = 206;
      effectIf(t === 9, "flame");
    }
  }
  function effectIf(test: boolean, kind: string) {
    if (test) effect(g, i, kind, p.x + f * 100, 110);
  }
  if (m === 14) {
    if ([0, 6, 7, 8].includes(id)) {
      if (t <= 12) slide(id === 7 ? -3 : -10);
      if (t === 7)
        shot(
          id === 6 ? "clone" : id === 8 ? "bar" : "fire",
          48,
          104,
          id === 6 ? 7 : 0,
          id === 6 ? 45 : 65,
          45,
          true,
        );
      return;
    }
    if (id === 2) {
      if (t === 5) {
        const bot = g.fx.find((e) => e.kind === "drone" && e.owner === i);
        if (bot) {
          bot.v = -f * 13;
          bot.life = bot.age + 28;
        } else shot("drone", 99, 85, 9, 50);
      }
      return;
    }
    if (id === 3 || id === 5) return;
    if (id === 1) {
      if (t < 16) slide(12);
      level = "low";
      down = true;
    }
    if (id === 4) {
      if (t < 9) slide(-11);
      else if (t < 20) slide(18);
      active = t >= 14 && t <= 20 && !p.contact;
    }
  }
  if (m === 15) {
    if (t === 5) {
      p.vy = id === 3 ? 7 : 13;
      p.y = 1;
    }
    if (t < 16) slide(id === 4 ? -5 : id === 2 ? 11 : 4);
    y += p.y * 0.65;
    down = true;
    if (id === 3) {
      reach = 243;
      if (!q.y) return;
    }
  }
  if (m === 16) {
    down = true;
    switch (id) {
      case 0:
        if (t === 23) {
          p.lock = targetX;
          effect(g, i, "target", p.lock, 0, 190, 0, 6, 88, 30);
        }
        active = t >= 16 && t <= 22 && !p.contact;
        dmg = 70;
        down = false;
        reach = 124;
        break;
      case 1:
        if (t <= 35) slide(9);
        active = [10, 15, 20, 25, 30, 38].includes(t);
        dmg = t === 38 ? 112 : 38;
        down = t === 38;
        break;
      case 2:
        if ([8, 22, 36].includes(t))
          shot("swarm", t === 22 ? 54 : 139, 101, 15, 90, 42);
        return;
      case 3:
        if (t < 12) slide(5);
        level = "throw";
        dmg = 310;
        reach = 122;
        break;
      case 4:
        if (t < 24 && (q.x - p.x) * f > -104) slide(15);
        if (t === 24) p.dir = q.x > p.x ? 1 : -1;
        if (t > 24 && t < 37 && (q.x - p.x) * f > 86) slide(12);
        active = [7, 12, 30, 35].includes(t);
        dmg = 82;
        down = t === 35;
        break;
      case 5:
        active = [10, 24, 38].includes(t);
        if (active) effect(g, i, "pulse", p.x, 100);
        reach = 315;
        dmg = 101;
        down = t === 38;
        break;
      case 6:
        if (t === 6 || t === 24) shot("clone", 112, 146, 17, 78, 58);
        return;
      case 7:
        if (t === 9)
          for (let n = 0; n < 3; n++)
            effect(
              g,
              i,
              "flame",
              p.x + f * (108 + n * 147),
              44,
              185,
              0,
              13,
              86,
              n * 9,
              true,
            );
        return;
      case 8:
        if (t === 7)
          for (let n = -1; n <= 1; n++)
            effect(
              g,
              i,
              "candle",
              targetX + f * n * 104,
              109,
              148,
              0,
              10,
              68,
              21 + n * 7,
            );
        return;
    }
  }
  if (!active) return;
  const behind = m === 16 && id === 5 ? reach : m === 16 && id === 4 ? 105 : 20;
  return () => {
    p.box = [p.x - f * behind, 548 - y - 26, f * (reach + behind), 46];
    const dist = (q.x - p.x) * f;
    if (
      dist >= -behind &&
      dist <= reach &&
      q.y <= y + 26 &&
      q.y + height(q) >= y - 20
    ) {
      if (strike(g, i, q.x - f * 22, y, dmg, level, true, down, m === 16)) {
        p.contact = true;
        if (level === "throw" && q.down) q.push = f * 23;
      }
    }
  };
}
function roundEnd(g: Game) {
  const [a, b] = g.p;
  if (!g.ko) {
    g.results.push(g.p.map(({ id, hp, best }) => ({ id, hp, best })));
    g.ko = true;
    g.pause = 80;
    return;
  }
  const losses = [a.hp <= b.hp, b.hp <= a.hp];
  for (let i = 0; i < 2; i++) if (losses[i]) g.teams[i].shift();
  const [x, y] = g.teams;
  if (!x.length || !y.length) {
    g.winner = x.length ? 0 : y.length ? 1 : 2;
    return;
  }
  g.p = g.p.map((old, i) => ({
    ...fighter(g.teams[i][0], i),
    hp: losses[i] ? 1000 : Math.min(1000, old.hp + 100),
    energy: old.energy,
  }));
  g.fx = [];
  g.freeze = 0;
  g.round++;
  g.time = 3600;
  g.ko = false;
  g.pause = 54;
}
export function step(g: Game, keys: number[]) {
  if (g.winner >= 0) return;
  g.tick++;
  if (g.pause) {
    if (g.ko) {
      g.freeze = Math.max(0, g.freeze - 1);
      g.fx = g.fx.filter((e) => ++e.age < e.life && !e.delay);
    }
    if (!--g.pause && g.ko) roundEnd(g);
    return;
  }
  for (const [i, p] of g.p.entries())
    if (p.move < 0 && !p.stun && !p.down) p.dir = g.p[1 - i].x > p.x ? 1 : -1;
  const taps = g.p.map((p, i) => read(p, keys[i]));
  if (g.freeze) {
    g.freeze--;
    return;
  }
  if (!g.training) g.time--;
  g.p.forEach((p, i) => {
    const q = g.p[1 - i];
    if (!q.stun && !q.down) {
      p.combo = 0;
      p.comboDamage = 0;
    }
  });
  g.p.forEach((p, i) => {
    move(p, taps[i]);
  });
  const [a, b] = g.p;
  separate(g);
  // Assemble both attacks before applying damage so identical strikes trade.
  const supers = g.p.map((p) => p.move === 16);
  const ax = a.x, bx = b.x;
  const contacts = [attack(g, 0, bx), attack(g, 1, ax)];
  separate(g);
  for (const apply of contacts) if (apply) apply();
  for (const e of g.fx) {
    if (e.delay) {
      e.delay--;
      continue;
    }
    e.age++;
    e.x += e.v;
    const q = g.p[1 - e.owner];
    if (
      e.damage &&
      Math.abs(e.x - q.x) <= e.r + 31 &&
      q.y <= e.y + e.r &&
      q.y + height(q) >= e.y - e.r
    ) {
      if (
        strike(
          g,
          e.owner,
          q.x,
          e.kind === "target" ? 100 : e.y,
          e.damage,
          e.low ? "low" : "mid",
          false,
          e.kind === "target",
          supers[e.owner],
        )
      ) {
        e.damage = 0;
        if (e.v || e.kind === "drone") e.life = 0;
      }
    }
  }
  g.fx = g.fx.filter((e) => e.age < e.life && e.x > -160 && e.x < 1440);
  if (g.training) {
    a.energy = b.energy = 300;
    for (const p of g.p) if (!p.hp && !p.down) p.hp = 1000;
  } else if (!a.hp || !b.hp || !g.time) roundEnd(g);
}
export function cpu(g: Game, i = 1) {
  const p = g.p[i],
    q = g.p[1 - i],
    d = Math.abs(q.x - p.x),
    f = q.x > p.x ? RIGHT : LEFT,
    back = f === RIGHT ? LEFT : RIGHT;
  const t = g.tick + 31 * p.id + g.round * 17,
    phase = t % 120;
  if (p.stun || p.down) return 0;
  if (p.move >= 0) {
    if (p.hit && p.move === 0 && t % 3 === 0) return U;
    if (p.hit && p.move === 2 && t % 4 === 0) return A;
    return 0;
  }
  if (p.y) return d < 150 && p.vy < 0 ? f | I : f;
  // A short reaction delay gives the player time to bait a dodge.
  const threat = g.fx.find(
    (e) =>
      e.owner !== i &&
      e.damage &&
      e.age >= 4 &&
      Math.abs(p.x - e.x) < 158 &&
      (!e.v || e.v * (p.x - e.x) > 0),
  );
  if (threat && phase < 93) {
    if (phase < 60 && d > 160) return ROLL;
    return back | (threat.low ? DOWN : 0);
  }
  if (
    q.move === 16 &&
    q.id === 0 &&
    q.t >= 43 &&
    q.t < 50 &&
    Math.abs(p.x - q.lock) < 129 &&
    phase < 66
  )
    return ROLL;
  if (q.move === 13 && q.t > 11 && d > 230 && phase < 46) return f | UP;
  if (q.move >= 0 && q.t > 4 && d < 200 && phase < 36)
    return back | (q.low ? DOWN : 0);
  if (t % 8 === 0 || (d < 106 && t % 4 === 0)) {
    if (
      p.energy >= 200 &&
      (d < (p.id === 3 ? 111 : 182) || ([0, 2, 6, 8].includes(p.id) && d > 340))
    )
      return SUPER;
    if (d < 122) return [J, K, U, DOWN | I, D, THROW, J][Math.floor(t / 4) % 7];
    if (d < 174) return phase < 52 ? I : K;
    if (d < 234 && [1, 4].includes(p.id)) return phase < 68 ? S : A;
    if (d > 220 && [0, 2, 5, 6, 8].includes(p.id) && phase < 68) return A;
    if (d > 260 && phase < 34) return f | UP;
  }
  if (phase > 109 && d < 200) return back;
  return d > bodySpace + 0.001 ? f : 0;
}
