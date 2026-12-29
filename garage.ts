const roadster = {
  acceleration: 19,
  speed: 45,
  grip: 1.1,
  charge: 1.15,
  flight: { cap: 68, nitro: 75, launch: 16, height: 4.2, thrust: 13 },
};
const golden = (base: number) => Math.round(base * 1300) / 1000;
type Car = Partial<Pick<typeof roadster, "flight">> &
  Omit<typeof roadster, "flight"> & {
    name: string;
    kind: string;
    skill: string;
    cooldown: number;
    duration: number;
    description: string;
    call: string;
    color: string;
    style: string;
  };
export const fleet: Car[] = [
  {
    name: "大黄狗",
    kind: "pulse",
    skill: "震地",
    cooldown: 8,
    duration: 24,
    description: "加速并震开 6 米内对手",
    call: "SHIBA EXPRESS",
    color: "#db7906",
    style: "均衡",
    acceleration: 14,
    speed: 38,
    grip: 1,
    charge: 1,
  },
  {
    name: "豆包 AI",
    kind: "guard",
    skill: "护盾",
    cooldown: 10,
    duration: 120,
    description: "两秒抵挡击打，减轻碰撞",
    call: "DOUBAO AI",
    color: "#387ff8",
    style: "稳弯",
    acceleration: 15,
    speed: 37.3,
    grip: 1.12,
    charge: 0.96,
  },
  {
    name: "赤焰号",
    kind: "ram",
    skill: "冲锋",
    cooldown: 9,
    duration: 54,
    description: "直线提速，撞开前车",
    call: "RED COMET",
    color: "#ec4229",
    style: "极速",
    acceleration: 12,
    speed: 39.4,
    grip: 0.955,
    charge: 0.89,
  },
  {
    name: "青竹号",
    kind: "dash",
    skill: "侧击",
    cooldown: 6,
    duration: 18,
    description: "按方向横冲，未按则向路中闪避",
    call: "BAMBOO",
    color: "#138069",
    style: "起步",
    acceleration: 17,
    speed: 37.2,
    grip: 1.04,
    charge: 1.03,
  },
  {
    name: "夜航鲸",
    kind: "drain",
    skill: "潮汐",
    cooldown: 10,
    duration: 36,
    description: "补 45% 氮气，减速 9 米内对手",
    call: "MIDNIGHT",
    color: "#6740ba",
    style: "集气",
    acceleration: 13,
    speed: 37.4,
    grip: 0.98,
    charge: 1.23,
  },
  {
    name: "极地狐",
    kind: "frost",
    skill: "冰封",
    cooldown: 9,
    duration: 90,
    description: "弯道加强抓地，冰冻身后 13 米内同线对手",
    call: "POLAR FOX",
    color: "#147898",
    style: "巡航",
    acceleration: 12.8,
    speed: 38.8,
    grip: 1.06,
    charge: 0.86,
  },
  {
    name: "Roadster",
    kind: "flight",
    skill: "腾飞",
    cooldown: 8,
    duration: 216,
    description: "升空 3.6 秒，空中叠加氮气再提速",
    call: "SKY 07",
    color: "#c51039",
    style: "飞行",
    ...roadster,
  },
  {
    name: "创始人·金龙",
    kind: "dragon",
    skill: "龙腾",
    cooldown: 7,
    duration: 300,
    description: "无敌飞行 5 秒，补一瓶氮气，自动过弯",
    call: "GOLDEN 08",
    color: "#ac5a08",
    style: "龙腾",
    acceleration: golden(roadster.acceleration),
    speed: golden(roadster.speed),
    grip: golden(roadster.grip),
    charge: golden(roadster.charge),
    flight: {
      cap: golden(roadster.flight.cap),
      nitro: golden(roadster.flight.nitro),
      launch: golden(roadster.flight.launch),
      height: golden(roadster.flight.height),
      thrust: golden(roadster.flight.thrust),
    },
  },
];
export const carIndex = (n: unknown) =>
  typeof n === "number" && Number.isInteger(n) && n >= 0 && n < fleet.length
    ? n
    : 0;
