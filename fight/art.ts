import { pose } from "./pose.ts";
import { roster, stats, height, type Player, type Game } from "./game.ts";
type C = CanvasRenderingContext2D;
const ink = "#101429",
  white = "#fff5da",
  steel = "#414868",
  deep = "#222942";
let c: C;
function oval(
  x: number,
  y: number,
  rx: number,
  ry: number,
  col: string,
  stroke = 0,
) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, 0, 0, 7);
  paint(col, stroke);
}
function paint(col: string, s: number) {
  c.fillStyle = col;
  c.fill();
  if (s) {
    c.lineWidth = s;
    c.strokeStyle = ink;
    c.stroke();
  }
}
function poly(col: string, s: number, ...pts: number[]) {
  c.beginPath();
  for (let i = 0; i < pts.length; i += 2) c.lineTo(pts[i], pts[i + 1]);
  c.closePath();
  paint(col, s);
}
function box(x: number, y: number, w: number, h: number, col: string) {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
}
function line(
  x: number,
  y: number,
  u: number,
  v: number,
  w: number,
  col: string,
) {
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(u, v);
  c.lineWidth = w;
  c.strokeStyle = col;
  c.stroke();
}
function group(x: number, y: number, r: number, draw: () => void) {
  c.save();
  c.translate(x, y);
  c.rotate(r);
  draw();
  c.restore();
}
function label(
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  align: CanvasTextAlign = "center",
) {
  c.textAlign = align;
  c.fillStyle = color;
  c.font = "italic 900 " + size + "px Arial, sans-serif";
  c.fillText(text, x, y);
}
const sin = Math.sin;
function limb(
  x: number,
  y: number,
  u: number,
  v: number,
  w: number,
  col: string,
  accent: string,
) {
  const d = Math.hypot(u - x, v - y);
  group(x, y, Math.atan2(v - y, u - x), () => {
    poly(
      col,
      4,
      -5,
      -w * 0.37,
      8,
      -w * 0.54,
      d - 5,
      -w * 0.4,
      d + 5,
      -w * 0.2,
      d + 3,
      w * 0.37,
      7,
      w * 0.5,
      -6,
      w * 0.23,
    );
    poly(
      "#070b254d",
      0,
      0,
      -w * 0.23,
      d * 0.38,
      w * 0.14,
      d,
      w * 0.05,
      d,
      w * 0.38,
      3,
      w * 0.42,
    );
    poly(accent, 0, 2, -w * 0.33, d * 0.7, -w * 0.35, 7, -w * 0.16);
    box(d * 0.7, -w * 0.36, 4, w * 0.72, accent);
  });
}
function head(id: number, a: string, l: string, t: number) {
  const skin = [
    "#dc8756",
    "#d88a62",
    "#f4c49d",
    "#a6523c",
    "#ce7342",
    "#ae6549",
    "#f5b89e",
    "#e59b66",
    "#d69979",
  ][id];
  const hair = [
    deep,
    "#cc3822",
    white,
    ink,
    "#62314d",
    "#ecdffd",
    ink,
    ink,
    "#ece5db",
  ][id];
  if (id === 0) {
    oval(-2, -2, 38, 39, white, 5);
    poly(a, 3, -34, -14, -23, -34, 4, -41, 24, -32, 15, -27, -16, -19);
    oval(12, 0, 31, 28, ink, 4);
    poly(
      "#a5382b",
      0,
      -14,
      -8,
      14,
      -24,
      35,
      -17,
      41,
      -2,
      36,
      14,
      8,
      23,
      -9,
      14,
    );
    poly(a, 0, -12, -8, 9, -21, 31, -17, 39, -5, 8, 2, -7, 12);
    poly(l, 0, -9, -8, 8, -18, 29, -16, 13, -13);
    poly(ink, 0, -3, 3, 37, -4, 32, 5, 8, 11);
    line(14, 5, 32, 0, 3, white);
    oval(-22, 6, 13, 15, deep, 4);
    oval(-22, 6, 7, 8, a);
    line(-29, -20, -32, -40, 4, ink);
    oval(-32, -40, 4, 4, a, 1);
    poly("#fff2cc", 0, 0, -12, 9, -18, 5, -9, -3, -6);
    line(-25, 7, -21, 2, 2, l);
    for (let i = 0; i < 3; i++) line(1 + i * 5, 27, 3 + i * 5, 23, 1.6, ink);
    line(21, -12, 29, -12, 2, white);
    line(25, -16, 25, -8, 2, white);
    return;
  }
  if (id === 4) {
    poly(
      hair,
      4,
      -14,
      -23,
      -44,
      -34,
      -64,
      -22,
      -69,
      15 + sin(t) * 6,
      -96,
      39,
      -61,
      35,
      -40,
      11,
      -35,
      -9,
    );
    poly(a, 0, -43, -25, -53, 10, -79, 34, -56, 23, -40, 0);
    oval(-29, -17, 8, 10, a, 3);
  }
  poly(
    skin,
    4,
    -20,
    -17,
    8,
    -28,
    28,
    -14,
    29,
    0,
    35,
    8,
    29,
    11,
    25,
    24,
    12,
    29,
    -9,
    20,
    -21,
    3,
  );
  poly("#7e33465e", 0, -17, -18, 6, -10, -2, 7, 13, 26, -10, 18);
  oval(-14, 5, 6, 8, skin, 2);
  poly(white, 1, 7, -1, 24, -5, 20, 4, 11, 4);
  oval(18, 0, 3, 4, ink);
  line(6, -7, 23, -5, 3, ink);
  line(16, 16, 24, 14, 2, ink);
  // Different silhouettes read even at card size.
  poly("#fff0c550", 0, 8, 7, 24, 5, 28, 11, 22, 9);
  line(9, 16, 15, 17, 1.3, "#884240");
  oval(19, -1.5, 1.1, 1.1, white);
  if (id === 1) {
    poly(
      hair,
      4,
      -15,
      1,
      -38,
      -5,
      -26,
      -11,
      -50,
      -30,
      -23,
      -26,
      -42,
      -47,
      -15,
      -36,
      -22,
      -56,
      3,
      -41,
      12,
      -53,
      37,
      -22,
      12,
      -13,
      -5,
      -15,
    );
    poly("#ff8841", 0, -35, -39, -8, -30, -15, -47, 18, -26, -13, -24);
    for (let j = 0; j < 4; j++)
      line(-3 + j * 4, 18 + j, 0 + j * 4, 15 + j, 1.5, ink);
  } else if (id === 2) {
    oval(-33, -28, 20, 21, white, 4);
    oval(-34, -28, 13, 13, steel, 2);
    poly(
      white,
      4,
      -18,
      1,
      -31,
      -6,
      -34,
      -27,
      -9,
      -46,
      16,
      -42,
      37,
      -24,
      37,
      -14,
      20,
      -20,
      27,
      -8,
      4,
      -19,
      -7,
      -8,
      -9,
      5,
      -20,
      19,
    );
    poly("#77cddd", 0, -28, -13, -24, -28, -17, -14, 4, -30, -10, -9, -18, 8);
    line(-12, 8, -13, 18, 3, a);
    oval(-12, 22, 4, 5, a, 1);
  } else if (id === 5) {
    for (let j = 0; j < 6; j++)
      group(
        -23 + j * 9,
        -20 - Math.sin(j * 0.57) * 10,
        -0.65 + j * 0.08,
        () => {
          poly(hair, 2, -6, 6, -11, -18, 0, -26, 8, -20, 5, 6);
          line(-6, -12, -1, -19, 3, a);
        },
      );
    poly("#594079", 2, -32, 2, -34, -20, -4, -15, 2, -9, -13, -5, -11, 3);
    line(6, 12, 15, 11, 2, ink);
    poly(ink, 0, 4, 21, 21, 25, 12, 32, 6, 28);
  } else if (id === 6) {
    poly(
      ink,
      3,
      -30,
      22,
      -39,
      28,
      -32,
      -19,
      -21,
      -33,
      4,
      -41,
      26,
      -30,
      34,
      -11,
      14,
      -13,
      9,
      -21,
      7,
      -11,
      -4,
      -10,
      -3,
      19,
      -13,
      34,
      -14,
      18,
    );
    poly("#23646a", 0, -30, -14, -21, -29, 12, -36, -5, -27, -18, 6);
    line(-27, -22, -15, -30, 3, a);
    line(-12, -31, 4, -33, 2, a);
    poly(a, 0, 1, -13, 8, -24, 6, -13);
  } else if (id === 8) {
    poly(
      "#ded1b9",
      4,
      -21,
      6,
      -40,
      -17,
      -25,
      -15,
      -49,
      -33,
      -15,
      -31,
      -28,
      -48,
      -1,
      -37,
      23,
      -40,
      34,
      -29,
      24,
      -16,
      7,
      -23,
      -8,
      -17,
      -8,
      1,
    );
    poly(
      white,
      0,
      -33,
      -29,
      -7,
      -27,
      -17,
      -40,
      1,
      -33,
      22,
      -37,
      29,
      -28,
      7,
      -30,
      -8,
      -23,
    );
    line(-17, -13, 0, -18, 2, steel);
    line(-14, -9, -6, -12, 2, steel);
    line(5, 18, 10, 12, 1, "#6f4249");
  } else {
    poly(
      hair,
      4,
      -16,
      1,
      -32,
      -10,
      -24,
      -16,
      -43,
      -30,
      -22,
      -28,
      -32,
      -42,
      -4,
      -36,
      18,
      -42,
      37,
      -25,
      24,
      -12,
      6,
      -17,
      -6,
      -6,
      -4,
      -18,
    );
    poly("#ffffff52", 0, -28, -27, 8, -32, 25, -25, 3, -28);
  }
  if (id === 4) {
    poly("#fa906d", 0, -23, -20, -14, -37, 10, -29, -12, -28);
    line(7, -5, 2, -9, 2, ink);
    oval(-11, 12, 4, 4, l, 1);
    poly(white, 1, 10, 14, 26, 13, 17, 20);
  }
  if (id === 1 || id === 4 || id === 7) {
    poly(a, 3, -29, -19, 22, -23, 30, -13, -26, -7);
    poly(a, 3, -26, -16, -75, -26 + 8 * sin(t), -57, -14, -83, 1, -24, -9);
  }
  if (id === 8) {
    line(-13, -6, 29, -4, 2, l);
    oval(18, 0, 11, 10, ink, 2);
    oval(18, 0, 8, 7, "#74234d");
    line(11, 2, 18, -6, 2, a);
    line(16, 5, 23, -3, 1, white);
  } else if (id === 1 || id === 2) {
    poly(ink, 2, -13, -7, 32, -11, 28, 4, 11, 9, 5, -1, -13, -2);
    poly(a, 0, 9, -6, 30, -9, 17, 4, 12, 4);
  }
  if (id === 2) {
    line(-23, -6, -38, -47, 3, ink);
    oval(-38, -47, 4, 4, a, 2);
    line(17, -6, 9, 4, 2, white);
  }
  if (id === 3) {
    poly(
      a,
      4,
      -31,
      -9,
      -29,
      -26,
      -10,
      -41,
      17,
      -39,
      30,
      -21,
      44,
      -16,
      42,
      -11,
      -15,
      -8,
    );
    box(-9, -35, 6, 22, white);
    box(-17, -27, 22, 6, white);
    poly(ink, 0, -12, 6, 9, 17, 27, 15, 24, 28, 11, 34, -11, 22);
  }
  if (id === 5 || id === 6) {
    oval(-14, 4, 14, 18, ink, 3);
    oval(-14, 4, 10, 13, a);
    oval(-14, 4, 6, 8, deep);
    line(-25, 2, -26, -26, 6, a);
  }
  if (id === 6) {
    poly(a, 0, 6, 7, 20, 12, 8, 11);
    poly(a, 3, -21, -16, -31, -52, -14, -32);
    line(-19, 1, -13, -3, 2, l);
    line(-14, 9, -8, 2, 2, l);
  }
  if (id === 7) {
    poly(white, 4, -25, -23, -38, -47, -9, -56, 24, -51, 26, -22);
    for (let j = 0; j < 3; j++)
      oval(j * 21 - 26, -49 - (1 - Math.abs(j - 1)) * 9, 19, 18, white, 3);
    for (let j = -1; j < 2; j++)
      oval(j * 21 - 5, -49 - (1 - Math.abs(j)) * 9, 18, 17, white);
    box(-25, -35, 51, 9, white);
    line(-16, -45, -11, -26, 2, "#b7b4c4");
    line(8, -46, 7, -28, 2, "#b7b4c4");
    poly(ink, 0, 4, 9, 18, 10, 28, 8, 34, 15, 19, 14, 9, 18, -1, 16);
  }
}
export function drawFighter(
  ctx: C,
  p: Player,
  tick: number,
  scale = 1,
  win = false,
) {
  c = ctx;
  const { id, move: m, t, dir } = p,
    { color: a, light: l } = roster[id],
    t0 = t * 0.01 + tick * 0.069 + id;
  const suit = [
    white,
    deep,
    deep,
    "#3e4762",
    deep,
    deep,
    "#eaedff",
    white,
    "#393953",
  ][id];
  const broad = id === 3 || id === 7,
    slim = [2, 4, 6].includes(id);
  const { bx, by, hip, lean, wind, ext, arc, kick, hurt, run, fallen, heavy } =
    pose(p, tick);
  const upper = m === 6 || m === 15,
    superMove = m === 16,
    cast = superMove && [0, 2, 6, 7, 8].includes(id);
  group(p.x, 548 - p.y, 0, () => {
    c.scale(dir * scale, scale);
    c.lineJoin = "round";
    c.lineCap = "round";
    if (fallen || (!p.hp && !win)) {
      const f = !p.hp ? 1 : fallen;
      c.translate(91 * f, -36 * f - 32 * sin(f * Math.PI));
      c.rotate(-1.53 * f);
    } else if (m === 18) {
      c.translate(0, -76);
      c.rotate((t / 25) * Math.PI * 2);
      c.scale(0.84, 0.69);
      c.translate(0, 107);
    }

    function leg(front: boolean) {
      const k = front ? 1 : -1,
        boot = front && kick ? ext : 0;
      const footX =
        (k * (broad ? 53 : 43) +
          run * k * 37 +
          (front ? -wind * 14 : wind * 8)) *
          (1 - boot) +
        boot * (m === 9 ? 95 : 157);
      const footY =
        (-13 -
          (p.y ? (front ? 48 : 19) : Math.max(0, -k * run) * 33) -
          (front && kick ? wind * 35 : 0)) *
          (1 - boot) -
        boot * (p.low ? 25 : m === 3 ? 115 : m === 11 ? 49 : 91);
      const kneeX =
          (k * 22 + 21 + run * k * 30 + (front ? wind * 13 : 0)) * (1 - boot) +
          boot * 83,
        kneeY =
          (hip + footY) / 2 -
          boot * 17 -
          (front && kick ? wind * 31 : 0) -
          (p.y ? 14 : 0);
      limb(
        0,
        hip,
        kneeX,
        kneeY,
        broad ? 49 : slim ? 32 : 39,
        front ? suit : deep,
        front ? a : steel,
      );
      limb(
        kneeX,
        kneeY,
        footX,
        footY,
        broad ? 36 : 29,
        deep,
        front ? a : steel,
      );
      oval(kneeX, kneeY, 13, 12, front ? a : steel, 3);
      group(footX, footY, boot * -0.45, () => {
        poly(front ? a : steel, 4, -16, -9, 6, -11, 25, 2, 28, 11, -16, 11);
        box(-14, 5, 39, 5, white);
        line(0, -6, 10, 0, 3, ink);
      });
    }
    function arm(front: boolean) {
      const k = front ? 1 : -1,
        reach = kick || m === 18 ? 0 : ext;
      const armSwing =
        front ||
        m === 17 ||
        cast ||
        (m === 13 && id === 1) ||
        (superMove && id === 1)
          ? reach
          : 0;
      const high = upper || win || (cast && id !== 6 && id !== 8);
      const dx = p.guard
        ? front
          ? 44
          : 26
        : front
          ? [63, 58, 69, 52, 72, 66, 79, 58, 62][id] -
            wind * 33 +
            hurt * 14 +
            run * 12
          : 12;
      const dy = p.guard
        ? -39
        : front
          ? [-13, -22, 1, -16, -18, -7, 7, 9, -11][id] +
            sin(t0) * 5 +
            wind * 20 +
            hurt * 26
          : -29;
      const wx = bx + dx + (high ? 35 - dx : 114 - dx) * armSwing,
        wy =
          by +
          dy +
          ((high ? -91 : m < 12 ? -stats(m)[5] - by : m === 12 ? 41 : 12) -
            dy) *
            armSwing -
          (win ? 83 : 0);
      const ex =
          (bx + k * 27 + (front ? 35 : 1)) * (1 - armSwing) +
          (bx + (high ? 17 : 62)) * armSwing,
        ey = (by + 42) * (1 - armSwing) + ((by + wy) / 2 - 4) * armSwing;
      limb(bx + 16 * k, by, ex, ey, broad ? 35 : 26, front ? suit : steel, a);
      limb(
        ex,
        ey,
        wx,
        wy,
        id === 1 || broad ? 34 : 24,
        front ? a : deep,
        front ? l : a,
      );
      group(wx, wy, armSwing * 0.4, () => {
        if (front && m >= 12 && m <= 16) {
          if (id === 1) {
            line(-9, 11, 14, -45, 12, ink);
            line(-9, 11, 14, -45, 7, white);
            poly(white, 3, 1, -60, 11, -46, 26, -55, 30, -38, 17, -29, 1, -37);
          }
          if (id === 7) {
            line(-6, 12, 31, -23, 11, ink);
            oval(53, -27, 41, 21, deep, 4);
            oval(53, -32, 40, 10, steel, 3);
            oval(54, -35, 32, 6, a);
          }
          if (id === 4) {
            box(-9, -28, 39, 33, ink);
            oval(25, -13, 11, 15, a, 3);
          }
          if (id === 8) {
            poly(white, 3, 4, -1, 17, -44, 43, -35, 25, 11);
            line(16, -14, 31, -24, 4, a);
          }
        }
        poly(
          front ? a : steel,
          4,
          -13,
          -6,
          -5,
          -18,
          12,
          -17,
          20,
          -7,
          18,
          9,
          4,
          16,
          -14,
          7,
        );
        line(-1, -13, 12, -11, 3, l);
        line(0, 4, 13, 0, 3, ink);
        poly("#10142950", 0, -12, 0, 4, 7, 16, 1, 16, 8, 4, 14, -12, 6);
        for (let j = 0; j < 3; j++)
          line(2 + j * 5, -9, 3 + j * 5, -5, 1.4, ink);
        if (id === 1 || id === 3) {
          box(-17, -12, 8, 21, ink);
          box(-16, -9, 5, 14, l);
        }
        if (id === 6) {
          poly(ink, 1, -6, -4, 1, -11, 7, -4, 0, 3);
          oval(1, -4, 2, 2, a);
        }
      });
    }
    leg(false);
    arm(false);
    if (id === 0)
      for (let i = 0; i < 2; i++)
        group(bx - 36 - i * 13, by + 16, 0.15, () => {
          poly(steel, 4, -12, -29, -5, -45, 9, -46, 13, -22, 13, 32, -13, 32);
          box(-9, -22, 20, 37, a);
          box(-8, -21, 5, 31, l);
          box(-12, 30, 24, 9, ink);
          if (p.y || m >= 13)
            poly(a, 0, -10, 39, 8, 39, -3, 74 + sin(t0 * 4) * 13);
        });
    if (id === 1) {
      group(bx - 38, by + 7, -0.5, () => {
        box(-7, -31, 14, 107, ink);
        box(-4, -29, 8, 99, steel);
        poly(
          steel,
          3,
          -7,
          -22,
          -17,
          -34,
          -15,
          -49,
          -7,
          -37,
          5,
          -37,
          10,
          -52,
          17,
          -42,
          14,
          -28,
          6,
          -21,
        );
      });
    }
    if (id === 3) {
      poly(
        deep,
        4,
        bx - 55,
        by - 10,
        bx - 21,
        by - 22,
        bx - 21,
        hip,
        bx - 53,
        hip - 6,
      );
      box(bx - 50, by + 13, 19, 8, l);
    }
    if (id === 5 || id === 6 || id === 8) {
      const edge = id === 8 ? 54 : 82;
      poly(
        id === 6 ? "#c3d6eb" : deep,
        4,
        bx - 24,
        by + 2,
        4,
        hip - 8,
        -22,
        hip + edge * 0.65,
        -25,
        hip + 14,
        -64 - sin(t0) * 6,
        hip + edge * 0.55,
        -46,
        hip + 1,
      );
      poly(a, 0, -46, hip, -52, hip + edge * 0.4, -32, hip + 5);
    }
    leg(true);
    const w = broad ? 47 : slim ? 30 : 36;
    poly(
      suit,
      5,
      bx - w,
      by + 12,
      bx - w * 0.8,
      by - 14,
      bx + 21,
      by - 17,
      bx + w,
      by + 13,
      27,
      hip - 16,
      33,
      hip + 4,
      -32,
      hip + 4,
    );
    poly(
      a,
      0,
      bx - w + 4,
      by + 10,
      bx + 10,
      by + 39,
      bx + w - 4,
      by + 7,
      23,
      hip - 4,
      -26,
      hip - 5,
    );
    poly(
      "#0a102e66",
      0,
      bx - w + 5,
      by + 11,
      bx - 10,
      by + 31,
      -8,
      hip,
      -28,
      hip - 1,
    );
    line(bx + 6, by - 7, 8, hip, 5, ink);
    box(-31, hip - 9, 63, 12, ink);
    box(2, hip - 7, 13, 8, l);
    if (id === 8 || id === 7)
      poly(
        id === 7 ? white : ink,
        2,
        bx - 18,
        by - 11,
        bx + 12,
        by - 8,
        15,
        hip,
        -25,
        hip + 21,
      );
    if (id === 8)
      poly(a, 1, bx + 4, by - 11, bx + 14, by - 9, 12, hip - 19, 2, hip - 27);
    if (id === 4)
      poly(
        a,
        4,
        bx - 18,
        by - 7,
        bx - 104,
        by - 25 + sin(t0) * 13,
        bx - 83,
        by - 3,
        bx - 124,
        by + 12,
        bx - 19,
        by + 9,
      );
    group(bx, by, Math.atan2(bx, 63), () => {
      switch (id) {
        case 0:
          poly(steel, 2, -21, -8, 19, -5, 23, 11, 9, 26, -18, 19);
          box(-14, 1, 28, 13, ink);
          for (let j = 0; j < 3; j++)
            box(-11 + 8 * j, 4, 5, 6, j === 0 ? a : l);
          line(-24, 29, -8, 37, 3, white);
          line(-24, 34, -8, 42, 2, ink);
          break;
        case 1:
          poly(
            "#965035",
            3,
            -30,
            -6,
            -20,
            -12,
            5,
            24,
            26,
            5,
            22,
            32,
            11,
            51,
            -20,
            50,
          );
          box(-20, 27, 30, 13, ink);
          box(-16, 30, 21, 7, a);
          oval(-20, 7, 4, 4, l, 1);
          break;
        case 2:
          poly(
            white,
            2,
            -25,
            -8,
            -10,
            -18,
            15,
            10,
            23,
            -5,
            28,
            8,
            13,
            25,
            -12,
            14,
          );
          line(1, 21, -2, 46, 3, ink);
          line(-9, 24, -10, 34, 3, l);
          break;
        case 3:
          for (const d of [-1, 1]) {
            box(d * 23 - 7, 0, 14, 47, ink);
            box(d * 23 - 5, 2, 10, 43, "#ffd143");
            box(d * 23 - 5, 19, 10, 8, white);
          }
          box(-11, 12, 23, 22, ink);
          box(-7, 20, 15, 5, white);
          box(-2, 15, 5, 15, white);
          break;
        case 4:
          line(-22, -4, 20, 57, 9, ink);
          box(-29, 23, 38, 24, ink);
          box(-24, 20, 13, 6, steel);
          oval(-9, 35, 12, 12, steel, 2);
          oval(-9, 35, 8, 8, ink);
          oval(-6, 31, 3, 3, l);
          break;
        case 5:
          poly(ink, 3, -31, -15, -5, 8, 0, 51, -24, 48);
          for (let j = 0; j < 6; j++)
            box(-16 + j * 5, 40, 3, -10 - 8 * sin(j + t0), l);
          line(-23, 4, -8, 10, 2, a);
          line(-22, 9, -10, 14, 2, a);
          break;
        case 6:
          poly(ink, 2, -22, -13, 9, 1, 22, -10, 10, 41);
          for (let j = 0; j < 3; j++) {
            line(-20, 8 + j * 7, -1, 29 + j * 7, 1.6, a);
            oval(-20, 8 + j * 7, 2, 2, l, 1);
          }
          poly(l, 1, 1, 11, 8, 4, 14, 10, 8, 22);
          break;
        case 7:
          poly(white, 3, -32, -4, -17, -11, 21, 23, 22, 47, -27, 47);
          for (let j = 0; j < 3; j++)
            for (let k = 0; k < 2; k++)
              oval(-15 + k * 16, 19 + j * 11, 2.4, 2.4, ink);
          poly(
            "#d12837",
            2,
            -25,
            -5,
            21,
            -9,
            13,
            8,
            -8,
            14,
            -6,
            34,
            -14,
            16,
            -28,
            22,
            -15,
            4,
          );
          break;
        case 8:
          poly(white, 2, -13, -8, 18, -9, 9, 32);
          poly(a, 1, 1, 0, 10, 1, 9, 9, 15, 32, 9, 45, 3, 36, 5, 9);
          poly(steel, 2, -24, -8, -12, -10, 4, 42, -23, 19, -15, 14);
          line(-25, 33, -11, 30, 3, white);
          oval(-17, 8, 3, 3, a);
          break;
      }
    });
    group(bx + 7, by - 39, lean * 0.009 + sin(t0) * 0.025, () =>
      head(id, a, l, t0),
    );
    if (m < 12 && !p.guard && !hurt && !win) {
      limb(bx + 11, by + 34, bx + 31, by + 5, 22, deep, a);
      oval(bx + 32, by + 2, 14, 14, a, 4);
      line(bx + 26, by - 4, bx + 36, by - 6, 3, l);
    }
    arm(true);
    if (arc && (!cast || id === 7)) {
      const endX = kick ? 167 : upper ? 55 : 142;
      const endY = kick
        ? p.low
          ? -26
          : m === 3
            ? -113
            : m === 11
              ? -49
              : -92
        : upper
          ? by - 95
          : m < 12
            ? -stats(m)[5]
            : by + 15;
      group(endX, endY, upper ? -1.16 : kick ? -0.24 : 0.03, () => {
        c.globalAlpha *= arc * 0.86;
        for (let j = 0; j < 3; j++) {
          const y = (j - 1) * 13;
          poly(
            j === 1 ? l : a,
            0,
            -(heavy ? 120 : 82),
            y - 6,
            0,
            y - 4,
            11,
            y,
            -24,
            y + 3,
          );
        }
      });
    }
  });
}
function backdrop() {
  const layer = document.createElement("canvas");
  layer.width = 1280;
  layer.height = 720;
  c = layer.getContext("2d")!;
  const sky = c.createLinearGradient(0, 0, 0, 500);
  sky.addColorStop(0, "#424584");
  sky.addColorStop(0.53, "#ea8387");
  sky.addColorStop(0.86, "#ffbf86");
  sky.addColorStop(1, "#654571");
  c.fillStyle = sky;
  c.fillRect(0, 0, 1280, 720);
  oval(747, 276, 114, 114, "#ffd39955");
  oval(747, 276, 92, 92, "#ffe7b0");
  for (let j = 0; j < 30; j++) {
    const x = ((j * 217) % 1420) - 100,
      y = ((j * 79) % 240) + 110;
    poly("#ffe6d033", 0, x, y, x + 200, y - 6, x + 272, y, x + 28, y + 6);
  }
  for (let j = 0; j < 26; j++) {
    const x = j * 53 - 12,
      y = 290 + sin(j * 7) * 40 - (98 * Math.abs(j - 13)) / 13;
    box(x, y, 53, 235, "#93597a");
    box(x + 9, y - 8, 31, 9, "#93597a");
    box(x + 16, y - 27, 2, 26, "#93597a");
    for (let a = 0; a < 4; a++)
      for (let b = 0; b < 10; b++)
        box(
          x + 5 + a * 12,
          y + 8 + b * 16,
          7,
          10,
          (a + b * j) % 7 ? "#734976" : "#ffce92",
        );
  }
  function building(x: number, y: number, w: number, h: number, sign: string) {
    box(x, y, w, h, "#232748");
    poly("#453966", 0, x, y, x + w, y + 14, x + w, y + h, x, y + h);
    for (let j = 0; j < Math.floor(w / 19); j++)
      for (let k = 0; k < h / 23 - 1; k++)
        box(
          x + j * 19 + 4,
          y + 18 + k * 23,
          13,
          17,
          (j * k + 2 * j + k) % 9 < 2 ? "#ffb183" : "#25274b",
        );
    for (let j = 0; j < 7; j++) box(x, y + 16 + j * 46, w, 4, "#756086");
    box(x - 4, y - 6, w + 8, 14, deep);
    box(x, y - 4, w, 2, "#f7aed0");
    c.shadowColor = "#fe8051";
    c.shadowBlur = 12;
    label(sign, x + w / 2, y - 13, 22, white);
    c.shadowBlur = 0;
  }
  building(-44, 193, 265, 345, "冠 捷 大 厦");
  building(234, 229, 118, 247, "");
  building(367, 279, 117, 188, "");
  building(862, 228, 129, 265, "");
  building(1004, 171, 318, 282, "");
  for (let j = 0; j < 5; j++) {
    box(977, 289 + j * 26, 316, 25, "#26294c");
    box(977, 289 + j * 26, 316, 4, j % 2 ? "#ff9878" : "#77bbda");
  }
  label("凯 德   ·   MALL", 1126, 357, 28, white);
  for (let i = 0; i < 3; i++) {
    c.beginPath();
    c.moveTo(0, 127 + i * 9);
    c.quadraticCurveTo(530, 352 + i * 13, 1280, 100 + i * 26);
    c.lineWidth = 2;
    c.strokeStyle = "#332e50";
    c.stroke();
  }
  for (let i of [75, 1205]) {
    box(i, 169, 12, 310, ink);
    box(i - 41, 180, 94, 9, ink);
    box(i - 24, 213, 60, 168, "#181c38");
    box(i - 21, 216, 54, 162, "#da464b");
    [..."太阳宫"].forEach((s, j) => label(s, i + 6, 262 + j * 45, 32, white));
  }
  box(0, 412, 1280, 83, "#151a38");
  for (let i = 0; i < 32; i++) {
    let x = i * 43;
    box(x, 412, 35, 9, i % 3 ? "#564266" : "#ffb677");
    box(x, 442, 4, 52, steel);
    box(x + 2, 441, 3, 49, "#17182d");
  }
  box(0, 439, 1280, 5, "#8381a0");
  box(0, 444, 1280, 5, ink);
  box(0, 491, 1280, 229, "#24253f");
  box(0, 495, 1280, 4, "#fa8658");
  for (let i = -10; i < 11; i++)
    line(640 + i * 113, 500, 640 + i * 308, 719, 2, "#13162c");
  for (let y of [515, 544, 599, 706]) {
    box(0, y, 1280, 2, "#16162c");
    box(0, y + 2, 1280, 1, "#413b59");
  }
  for (let j = 0; j < 44; j++)
    box(
      (j * 773) % 1280,
      501 + (j % 37) * 3,
      16 + (j % 5) * 14,
      2,
      "#f694892b",
    );
  for (let j = 0; j < 18; j++)
    poly(
      "#d593704f",
      0,
      j * 80,
      563,
      j * 80 + 60,
      563,
      j * 80 + 49,
      572,
      j * 80 - 11,
      572,
    );
  c.save();
  c.translate(640, 601);
  c.scale(1, 0.46);
  label("SUN   CIRCUIT", 0, 0, 60, "#ffdda54f");
  c.restore();
  return layer;
}
function ring(
  x: number,
  y: number,
  r: number,
  color: string,
  w: number,
  start = 0,
  length = Math.PI * 2,
) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.beginPath();
  c.arc(x, y, r, start, start + length);
  c.stroke();
}
function flare(x: number, y: number, r: number, color: string) {
  const f = c.createRadialGradient(x, y, 0, x, y, r);
  f.addColorStop(0, color + "c0");
  f.addColorStop(0.55, color + "48");
  f.addColorStop(1, color + "00");
  c.fillStyle = f;
  c.fillRect(x - r, y - r, r * 2, r * 2);
}
function special(p: Player, q: Player) {
  const { id, t, x, dir } = p,
    { color: a, light: l } = roster[id];
  const amount = Math.min(1, t / 4, (p.end - t) / 14);
  c.save();
  c.globalAlpha *= amount;
  const gradient = c.createLinearGradient(0, 200, 0, 620);
  gradient.addColorStop(0, "#12102310");
  gradient.addColorStop(1, "#0b1229bc");
  c.fillStyle = gradient;
  c.fillRect(0, 0, 1280, 620);
  // The directional effects never obscure the defensive cue at the feet.
  group(x, 430, 0, () => {
    c.scale(dir, 1);
    flare(0, 22, 185, a);
    if (t < 16) {
      for (let j = 0; j < 18; j++) {
        const ang = (j * Math.PI) / 9,
          rad = 125 + (16 - t) * 12;
        line(
          Math.cos(ang) * rad,
          Math.sin(ang) * rad,
          Math.cos(ang) * (rad + 45),
          Math.sin(ang) * (rad + 45),
          j % 2 ? 2 : 4,
          j % 2 ? l : a,
        );
      }
    }
    switch (id) {
      case 0: {
        const r = 92;
        if (t > 34) break;
        for (let k of [42, 139]) {
          box(k - 5, -112, 12, 225, ink);
          box(k, -107, 3, 214, a);
          for (let j = 0; j < 9; j++)
            line(k - 5, j * 24 - 107, k + 7, j * 24 - 84, 3, steel);
        }
        for (let j = 0; j < 3; j++) box(41, -108 + j * 85, 102, 5, steel);
        if (t > 14 && t < 41) {
          c.globalAlpha *= Math.min(1, (41 - t) / 18);
          flare(r, 73, 115, "#ff7331");
          for (let j = 0; j < 14; j++) {
            const d = (t - 14) * 5;
            oval(
              r + (j % 2 ? 1 : -1) * d * (0.3 + j / 15),
              91 - ((j * 71) % 30) - d * 0.23,
              12 + d * 0.21,
              9 + d * 0.22,
              j % 2 ? "#ffdeac87" : "#b9bdd87a",
            );
          }
        }
        break;
      }
      case 1:
        for (let j = 0; j < 3; j++)
          group(
            22 + j * 57,
            -87 + (j % 2) * 126,
            t * 0.17 * (j % 2 ? -1 : 1),
            () => {
              const r = j === 0 ? 72 : 41;
              for (let k = 0; k < 10; k++) {
                c.rotate(0.6283);
                box(-6, r - 7, 13, 19, a);
              }
              ring(0, 0, r - 6, a, 13);
              ring(0, 0, r - 18, l, 2);
              ring(0, 0, 12, a, 6);
            },
          );
        for (let k = 0; k < 8; k++) {
          const y = -73 + k * 20;
          box(((t * 23 + k * 41) % 300) - 135, y, 94, 3, "#ffde6980");
        }
        break;
      case 2:
        for (let j = 0; j < 3; j++) {
          const y = j === 1 ? 64 : -29;
          if (t < 8 + 14 * j) {
            line(68, y, 820, y, 1, a);
            for (let k = 0; k < 10; k++)
              box(80 + k * 69, y - 2, 18, 4, "#c4ffffa0");
          }
        }
        for (let j = 0; j < 4; j++)
          ring(0, -32, 106 + j * 13, a, 2, t * 0.09 + j * 1.6, 1.9);
        break;
      case 3: {
        // Winch, cable and hook spanning the grab distance.
        box(0, 112, 124, 5, a);
        if (t < 13)
          for (let j = 0; j < 4; j++) box(7 + j * 31, 103, 16, 5, white);
        break;
      }
      case 4: {
        const u = (q.x - x) * dir;
        for (let j = 0; j < 9; j++)
          box(-j * 46, -101 + ((t * 7 + j * 23) % 202), -90, 4, a + "90");
        for (let dx of [-1, 1])
          for (let dy of [-1, 1]) {
            line(u + dx * 75, dy * 109, u + dx * 50, dy * 109, 4, l);
            line(u + dx * 75, dy * 109, u + dx * 75, dy * 83, 4, l);
          }
        ring(u, -14, 62, a, 2);
        ring(u, -14, 72, l, 2, t * 0.13, 1.5);
        break;
      }
      case 5:
        for (let j = 0; j < 6; j++) {
          const r = 45 + ((t * 8 + j * 50) % 272);
          ring(0, 10, r, j % 2 ? a : l, j % 2 ? 4 : 2, t * 0.05 + j * 2.1, 1.9);
        }
        for (let k = -23; k <= 23; k++) {
          const h = 9 + (1 + sin(t * 0.42 + k * 0.84)) * 22;
          box(k * 13, 113 - h, 7, h, k % 2 ? a : l);
        }
        break;
      case 6:
        for (let j = 0; j < 2; j++)
          group(38 + j * 63, 0, 0, () => {
            c.scale(0.31, 1);
            for (let k = 0; k < 5; k++)
              ring(
                0,
                0,
                110 + k * 6,
                k % 2 ? a : l,
                3,
                j * 3 + k + t * 0.08,
                2.2,
              );
          });
        for (let k = 0; k < 19; k++) {
          const u = ((t * 7 + k * 63) % 320) - 65,
            y = k * 14 - 130;
          box(u, y, k % 3 ? 7 : 24, 3, a);
          box(u + 12, y, 6, 3, l);
        }
        break;
      case 7:
        for (let j = 0; j < 3; j++) {
          const u = 108 + 147 * j,
            eta = 9 + 9 * j - t;
          if (eta > 0) {
            oval(u, 113, 76, 9, "#ff752d67");
            box(u - 72, 111, 144, 4, a);
            box(u - 72, 111, (144 * eta) / 27, 4, l);
          } else flare(u, 68, 139, "#ff6b24");
        }
        for (let j = 0; j < 43; j++) {
          const h = (t * 7 + 43 * j) % 240;
          line(
            10 + j * 9,
            h * -1 + 116,
            20 + j * 9,
            h * -1 + 102,
            2,
            j % 2 ? a : l,
          );
        }
        break;
      case 8:
        for (let j = -10; j <= 10; j++) box(j * 64, -241, 1, 350, "#ff76c056");
        for (let j = 0; j < 8; j++)
          box(-740, 109 - j * 48, 1640, 1, "#ff76c056");
        for (let j = 0; j < 18; j++) {
          const start = -140 + j * 41,
            price = (n: number) => 76 + sin(n * 2.4 - t * 0.12) * 40 - 10 * n;
          line(start, price(j), start + 41, price(j + 1), 4, l);
        }
        break;
    }
  });
  c.restore();
}
function impactBurst(
  x: number,
  y: number,
  r: number,
  age: number,
  blocked: boolean,
  a: string,
  sign: number,
) {
  const u = Math.min(1, age / (r > 100 ? 20 : 13));
  group(x, y, 0, () => {
    c.scale(sign, 1);
    c.globalAlpha *= 1 - u;
    if (blocked) {
      for (let n = 0; n < 3; n++)
        ring(
          42,
          0,
          51 + u * 43 + n * 8,
          n % 2 ? white : "#59eafa",
          n === 0 ? 6 : 2,
          2.08,
          2.12,
        );
      flare(4, 0, 64, "#82ddff");
      return;
    }
    flare(0, 0, r * 0.92, a);
    ring(0, 0, r * (0.21 + 0.75 * u), white, (1 - u) * 3);
    for (let j = 0; j < 17; j++) {
      const theta = j * 2.398 + 0.22,
        d = r * (0.4 + Math.abs(sin(j * 7)) * 0.62),
        h = (0.3 + u) * d;
      group(
        h * Math.cos(theta) + r * u * 0.6,
        h * Math.sin(theta) + u * u * 44,
        theta,
        () => {
          poly(
            j % 3 === 0 ? a : j % 3 === 1 ? white : "#ffb431",
            0,
            0,
            -3,
            0,
            3,
            d * (1 - u) * 0.78,
            0,
          );
        },
      );
    }
    group(0, 0, -0.26, () => {
      c.scale(1 - u, 1 - u);
      poly(
        "#fff8c7",
        0,
        -r,
        -4,
        -12,
        -13,
        -29,
        -r * 0.66,
        6,
        -15,
        r * 1.4,
        0,
        18,
        11,
        31,
        r * 0.55,
        -9,
        12,
      );
      oval(0, 0, 14, 14, white);
    });
  });
}

let bg: HTMLCanvasElement;
export function scene(ctx: C, g: Game, boxes = false, quiet = false) {
  bg ??= backdrop();
  c = ctx;
  c.save();
  c.lineCap = "round";
  c.lineJoin = "round";
  if (!quiet && g.freeze > 2) {
    const r = g.freeze - 2;
    c.translate(640 + sin(g.tick * 7) * r, 360 + sin(g.tick * 12) * r * 0.45);
    c.scale(1 + r * 0.003, 1 + r * 0.003);
    c.translate(-640, -360);
  }
  // Scale about the fighters, clamped so the camera never uncovers the canvas.
  const [left, right] = g.p;
  const z = quiet
    ? 1
    : 1 +
      Math.max(0, Math.min(0.22, (750 - Math.abs(left.x - right.x)) * 0.00047));
  const center = Math.max(
    640 / z,
    Math.min(1280 - 640 / z, (left.x + right.x) / 2),
  );
  c.translate(640, 393);
  c.scale(z, z);
  c.translate(-center, -393);
  c.drawImage(bg, 0, 0);
  g.p.forEach((p, i) => {
    if (p.move === 16 && !g.ko) special(p, g.p[1 - i]);
  });
  const order = left.move >= 0 && right.move < 0 ? [right, left] : g.p;
  for (const p of order) {
    const a = roster[p.id].color;
    oval(p.x, 549, 83 - p.y * 0.13, 13, ink + "99");
    if (p.dash || p.move === 18 || (p.move === 16 && p.id === 4)) {
      c.save();
      c.globalAlpha = 0.27;
      drawFighter(c, { ...p, x: p.x - p.dir * 45 }, g.tick);
      c.restore();
    }
    if (!g.ko && p.move === 16 && p.id === 0 && p.t <= 23)
      rocket(p.x + p.dir * 91, 541 - Math.max(0, p.t - 15) * 71, -1.57, 1.3);
    const won = g.ko && p.hp > g.p[1 - g.p.indexOf(p)].hp;
    drawFighter(
      c,
      won
        ? {
            ...p,
            move: -1,
            y: 0,
            guard: 0,
            stun: 0,
            walk: 0,
            flash: 0,
            down: 0,
          }
        : p,
      g.tick,
      1,
      won,
    );
    if (p.move === 16 && p.id === 3 && p.t < 24 && !g.ko) {
      const lift = -22 * Math.min(10, Math.abs(p.t - 12));
      group(p.x + 95 * p.dir, 314 + lift, 0, () => {
        line(0, -250, 0, 0, 6, ink);
        line(1, -250, 1, 0, 2, white);
        box(-27, -22, 54, 25, ink);
        for (let j = -2; j <= 1; j++)
          line(j * 12 + 4, -17, j * 12, -2, 7, "#ffd052");
        ring(0, 14, 15, "#e2ebff", 8, -1.57, 4.96);
      });
    }
    if (p.flash > 3 && !g.ko) flare(p.x, 548 - p.y - 115, 84, "#ff9443");
    if (p.guard && p.stun)
      oval(p.x + p.dir * 43, 548 - (p.low ? 70 : 125), 19, 70, "#7aefff99");
    if (p.move === 14 && [3, 5].includes(p.id))
      oval(p.x, 427, 92, 117, a + "44");
    if (boxes) {
      box(p.x - 31, 548 - p.y - height(p), 62, height(p), "#61fff963");
      if (p.box) {
        const [x, y, w, h] = p.box;
        box(x, y, w, h, "#ff294fa8");
      }
    }
  }
  function rocket(x: number, y: number, angle: number, size: number) {
    group(x, y, angle, () => {
      c.scale(size, size);
      poly("#ff6833", 3, -28, -13, -58, -8, -95, 0, -53, 9, -28, 12);
      poly("#ffe153", 0, -25, -7, -72, 0, -25, 8);
      poly("#ff5739", 4, -30, -25, 7, 0, -30, 25);
      poly(white, 4, -34, -13, 20, -13, 47, 0, 20, 13, -34, 13);
      poly("#ff6341", 0, 16, -12, 43, 0, 16, 12);
      oval(1, 0, 8, 8, "#64e4ff", 3);
    });
  }
  for (const e of g.fx) {
    const { x, kind, age, delay, owner } = e,
      y = 548 - e.y,
      p = g.p[owner],
      a = roster[p.id].color;
    if (boxes && e.damage && !delay)
      box(x - e.r, y - e.r, 2 * e.r, 2 * e.r, "#ff294f78");
    if (kind === "target" || kind === "candle") {
      if (delay) {
        oval(x, 547, e.r, 13, "#ff563477");
        box(x - e.r, 543, e.r * 2, 5, white);
        box(x - e.r, 543, (e.r * 2 * delay) / 30, 5, "#ff5838");
        group(x, 539, 0, () => {
          c.scale(1, 0.24);
          ring(0, 0, e.r, white, 4);
          ring(0, 0, e.r + delay * 2, a, 6);
        });
        label("▼  " + delay, x, 506, 20, white);
        if (kind === "target") {
          box(x - 1, 180, 2, 340, "#ff915299");
          ring(x, 425, 29 + delay * 1.5, white, 2, age + delay * 0.12, 4.9);
        }
        if (kind === "target" && delay < 13)
          rocket(x, 465 - delay * 52, 1.57, 1.6);
      } else if (kind === "target") burst(x, 540, 156, age);
      else {
        box(x - 24, 216, 48, 332, a);
        box(x - 17, 221, 8, 327, white);
        box(x - 4, 157, 8, 400, a);
        label("▲ 10%", x, 155, 19, white);
      }
      continue;
    }
    if (kind === "missile") rocket(x, y, e.v > 0 ? 0 : Math.PI, 0.77);
    else if (kind === "clone") {
      c.save();
      c.globalAlpha = 0.74;
      for (let j = 0; j < 13; j++)
        box(
          x,
          y - 95 + j * 15,
          -Math.sign(e.v) * (60 + 40 * sin(j + age)),
          3,
          a,
        );
      drawFighter(
        c,
        { ...p, x, y: 0, dir: e.v > 0 ? 1 : -1, move: 2, t: 11, end: 28 },
        g.tick,
      );
      c.restore();
      for (let j = 0; j < 9; j++)
        box(x - 55, y - 108 + 24 * j, 119, 4, a + "aa");
    } else if (kind === "swarm" || kind === "drone") {
      if (e.v) {
        box(x, y, -Math.sign(e.v) * 131, 4, a);
        flare(x, y, 55, a);
      }
      if (kind === "swarm")
        for (const dy of [-1, 1]) {
          const u = x - Math.sign(e.v) * 49,
            v = y + dy * 33;
          line(u - 19, v - 4, u + 19, v - 4, 4, a);
          oval(u, v, 13, 9, steel, 2);
          oval(u, v, 6, 4, a);
        }
      for (const d of [-1, 1]) {
        line(x, y, x + 34 * d, y - 10, 7, ink);
        oval(x + 34 * d, y - 13, 21, 3, a);
      }
      oval(x, y, 22, 14, white, 4);
      oval(x, y + 1, 9, 8, ink);
      oval(x, y, 6, 5, a);
    } else if (kind === "spark" || kind === "block")
      impactBurst(x, y, e.r, age, kind === "block", a, p.dir);
    else if (kind === "flame" || kind === "fire") {
      flare(x, 504, 101, "#ff621a");
      for (let j = -3; j <= 3; j++) {
        const h =
          (kind === "fire" ? 55 : 139) *
          (1 + sin(age * 0.65 + j * 2) * 0.23) *
          (1 - 0.07 * Math.abs(j));
        const wobble = sin(j + age * 0.45) * 20;
        group(x + j * 20, 548, 0, () => {
          for (let k = 0; k < 3; k++) {
            const z = 1 - k * 0.31;
            c.beginPath();
            c.moveTo(-26 * z, 0);
            c.bezierCurveTo(
              -57 * z,
              -h * 0.39 * z,
              18 * z,
              -h * 0.4 * z,
              wobble,
              -h * z,
            );
            c.quadraticCurveTo(wobble + 48 * z, -h * 0.39 * z, 21 * z, 0);
            paint(["#f33920", "#ff932d", "#fff99e"][k], 0);
          }
          oval(wobble, -h - 12, 3, 6, j % 2 ? "#ffdc52" : "#fffce3");
        });
      }
    } else if (kind === "card" || kind === "blade")
      group(x, y, age * 0.34, () => {
        box(-25, -15, 50, 30, white);
        box(-22, -11, 44, 22, a);
        label("◆", 0, 6, 16, ink);
      });
    else if (kind === "bar") box(x - 14, 464, 28, 84, a);
    else {
      c.beginPath();
      c.arc(x, y, kind === "pulse" ? age * 24 : 29, 0, 7);
      c.lineWidth = 7;
      c.strokeStyle = a;
      c.stroke();
    }
  }
  if (g.tick - g.impact.at < 22 && g.serial > 0) {
    const e = g.impact,
      t = g.tick - e.at;
    c.save();
    c.globalAlpha = Math.min(1, (22 - t) / 7);
    const x = Math.max(80, Math.min(1200, e.x + g.p[e.side].dir * 64));
    const y = Math.max(175, Math.min(387, 508 - e.y)) - t * 1.9;
    c.shadowColor = ink;
    c.shadowBlur = 5;
    c.shadowOffsetY = 3;
    label(
      e.blocked ? "GUARD" : "−" + e.damage,
      x,
      y,
      e.blocked ? 20 : 22 + e.force * 5,
      e.blocked ? "#98fcff" : white,
    );
    c.restore();
  }
  function burst(
    x: number,
    y: number,
    r: number,
    age: number,
    color = "#ff6a1f",
  ) {
    group(x, y, 0.07 * age, () => {
      c.globalAlpha = Math.max(0, 1 - age / 15);
      for (let j = 0; j < 12; j++) {
        c.rotate(0.524);
        const d = r * (0.45 + 0.65 * Math.abs(sin(j * 21)));
        poly(j % 2 ? white : color, 0, age * 3, -10, d, 0, age * 3, 10);
      }
      oval(0, 0, r * 0.28, r * 0.28, "#fff6a1");
    });
  }
  c.restore();
}
