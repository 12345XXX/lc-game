import { bindTouch } from "./touch.ts";
import { KartAudio } from "./engine.ts";
import { Pace } from "./pace.ts";
import { lookouts } from "./lookouts.ts";
import { altitude } from "./combat.ts";
import { fleet } from "./garage.ts";
import { recordCrossing, standings, readResults } from "./results.ts";
import { showHistory, finishRace, updateBoard } from "./scoreboard.ts";
import { tracks, trackIndex } from "./tracks.ts";
import { scenery } from "./scenery.ts";
let course = tracks[0];
let { name: trackName, L, finish, point, heading, dot } = course;
let signs = course.corners;
let outline = new Path2D();
import { InputBuffer } from "./controls.ts";
import * as T from "three";
import { kart, mesh, label } from "./model.ts";
import { city } from "./city.ts";
import { create, dt, step } from "./race.ts";
type Elements = {
  start: HTMLButtonElement;
  code: HTMLInputElement;
  map: HTMLCanvasElement;
};
const $ = <K extends string>(id: K) =>
  document.getElementById(id) as K extends keyof Elements
    ? Elements[K]
    : HTMLElement;
const mobile = matchMedia("(pointer: coarse), (max-width: 760px)").matches;
document.documentElement.classList.toggle("phone", mobile);
const showroom = $("showroom");
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
document.body.append(renderer.domElement);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
const camera = new T.PerspectiveCamera(48, 1, 0.1, 900);
function resize() {
  const preview = mobile && !$("garage").hidden;
  const parent = preview ? showroom : document.body;
  if (renderer.domElement.parentElement !== parent)
    parent.append(renderer.domElement);
  const width = preview
    ? showroom.clientWidth
    : document.documentElement.clientWidth;
  const height = preview
    ? showroom.clientHeight
    : document.documentElement.clientHeight;
  renderer.setPixelRatio(
    Math.min(
      1.5,
      devicePixelRatio,
      Math.sqrt((mobile ? 850000 : 2350000) / (width * height)),
    ),
  );
  renderer.setSize(width, height);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}
resize();
window.onresize = resize;
if (mobile)
  new MutationObserver(resize).observe($("garage"), {
    attributeFilter: ["hidden"],
  });
const studio = new T.Scene();
let sunCity: T.Scene, track: T.Scene;
function lighting(s: T.Scene, outdoors: boolean) {
  s.add(new T.HemisphereLight(0xfffaff, 0xffe2cc, outdoors ? 1.45 : 1.95));
  const sun = new T.DirectionalLight(0xfff7eb, 2.07);
  sun.position.set(6, 9, 5);
  if (outdoors) {
    sun.position.set(-600, 280, 522);
    sun.target.position.set(-360, 0, 578);
    s.add(sun.target);
    sun.shadow.mapSize.setScalar(mobile ? 1024 : 3072);
    Object.assign(sun.shadow.camera, {
      left: -270,
      right: 270,
      top: 270,
      bottom: -270,
      near: 10,
      far: 760,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.castShadow = true;
    sun.shadow.normalBias = 0.19;
    sun.shadow.bias = -0.0002;
    sun.shadow.autoUpdate = false;
    sun.shadow.needsUpdate = true;
  }
  s.add(sun);
}
lighting(studio, false);
function originalScene() {
  if (!sunCity) {
    sunCity = city();
    lighting(sunCity, true);
  }
  return sunCity;
}
const stand = mesh(
  studio,
  new T.CylinderGeometry(2.55, 2.48, 0.18, 80),
  0xf8fcf6,
  0,
  -0.095,
  0,
);
const plinth = mesh(
  studio,
  new T.CylinderGeometry(2.48, 2.45, 0.12, 80),
  0x163958,
  0,
  -0.232,
  0,
);
const cars = fleet.map((v) => v.name);
let rush = false;
let k = 0,
  models = cars.map((_, j) => kart(j));
function select(n) {
  k = (n + fleet.length) % fleet.length;
  const spec = fleet[k];
  const dragon = spec.kind === "dragon";
  $("garage").classList.toggle("dragon", dragon);
  stand.visible = plinth.visible = !dragon;
  if (dragon) models[k].userData.effects.shadow.visible = false;
  models.forEach((v, i) => {
    studio.add(v);
    v.visible = i === k;
    $("list").children[i].className = i === k ? "on" : "";
  });
  $("caption").innerHTML =
    cars[k] +
    "<small>0" +
    (k + 1) +
    "　/　" +
    spec.call +
    "　·　" +
    spec.style +
    "</small>";
  $("skillInfo").textContent =
    (spec.kind === "dragon" ? "口令解锁 · " : mobile ? "" : "F · ") +
    spec.skill +
    "  /  " +
    spec.cooldown +
    " 秒　" +
    spec.description;
  $("ratings").replaceChildren(
    ...[
      [rush ? "基准速度" : "极速", Math.round(spec.speed * 3.6) + " km/h"],
      ["加速", spec.acceleration + " m/s²"],
      ["抓地", Math.round(spec.grip * 100) + "%"],
      ["集气", Math.round(spec.charge * 1000) / 10 + "%"],
    ].map(([label, value]) => {
      const item = document.createElement("div");
      const score = document.createElement("b");
      score.textContent = value;
      item.append(label, score);
      return item;
    }),
  );
}
cars.forEach((name, j) => {
  const btn = document.createElement("button");
  if (fleet[j].kind === "dragon") btn.dataset.dragon = "";
  btn.innerHTML =
    '<b style="background:' + fleet[j].color + '">0' + (j + 1) + "</b>" + name;
  btn.onclick = () => select(j);
  $("list").append(btn);
});
select(0);
let racing = false,
  self = 0,
  sock,
  players = [],
  departed = [],
  tick = 0,
  local = create(),
  seq = 0,
  history = [],
  last = performance.now(),
  acc = 0;
const buffer = new InputBuffer();
const vehicles = new Map(),
  keys = new Set();
const pad = bindTouch(
  $("pad"),
  () => {
    if (racing && tick > 0 && !pausePanel.open) advanceTo(performance.now());
  },
  () => {
    if (!racing || pausePanel.open || $("hud").hidden) return;
    if (tick <= 0) buffer.reset(controls());
    else buffer.change(controls());
  },
);
if (mobile) {
  const heights = ["标准", "高位", "低位"];
  let height = 0;
  try {
    height = Math.max(
      0,
      heights.indexOf(localStorage.getItem("sun.padHeight")),
    );
  } catch {}
  function showHeight() {
    document.documentElement.dataset.lift = String(height);
    document.querySelectorAll<HTMLButtonElement>(".raisePad").forEach((btn) => {
      btn.textContent = "按键高度 · " + heights[height] + " ⇅";
      btn.onclick = () => {
        height = (height + 1) % heights.length;
        try {
          localStorage.setItem("sun.padHeight", heights[height]);
        } catch {}
        showHeight();
      };
    });
  }
  showHeight();
  $("pause").textContent = "暂停";
  $("exit").textContent = "退出";
  $("pausePanel").querySelector("p").textContent =
    "继续后自动加速。按住刹车可减速或倒车。";
  $("manual").querySelector("h2").textContent = "触屏驾驶";
  const tips = [
    "自动加速。左手按住右箭头，右手按漂移至少 0.25 秒。松开漂移，左手滑到左箭头回正。轻点松油，松手时小喷。",
    "按住松油，同向再漂约 0.15 秒。出现两个 ◆ 后反打方向，放开松油喷第一次，再点一次松油喷第二次。",
    "第一喷后按住松油，重复同向短漂和反打，放开松油续喷。",
    "长漂结束后反打方向，在 0.34 秒内再点漂移，车尾回正后轻点松油。",
  ];
  $("manual")
    .querySelectorAll("p")
    .forEach((p, i) => (p.textContent = tips[i]));
  $("manual").querySelector("small:last-child").textContent =
    "金色键发动车型技能。◆ 表示小喷机会。氮气键亮起时点按用瓶。";
}

const recordName = () => (rush ? trackName + " · 狂飙" : trackName);
const pauseText = $("pausePanel").querySelector("p");
const classicPause = pauseText.textContent;
const classicHint = $("hint").innerHTML;
function setRush(enabled: boolean) {
  rush = enabled;
  select(k);
  $("help").textContent = rush ? "狂飙教学" : "漂移教学";
  $("rush").setAttribute("aria-pressed", String(rush));
  $("classic").setAttribute("aria-pressed", String(!rush));
  $("hud").classList.toggle("rush", rush);
  $("solo").textContent = rush ? "单人狂飙 ↗" : "单人试跑 ↗";
  $("host").textContent = rush ? "创建狂飙房" : "创建房间";
  pauseText.textContent = rush
    ? "狂飙持续加速，不能刹车。有效漂移结束后自动小喷。"
    : classicPause;
  $("hint").innerHTML = rush
    ? "狂飙 · 持续加速，禁止刹车　← → 转向　Shift 漂移后自动小喷　Ctrl 氮气　R 复位"
    : classicHint;
}
$("classic").onclick = () => setRush(false);
$("rush").onclick = () => setRush(true);
let fighting = false;
$("fight").onclick = () => openMode(false);
$("pulseMode").onclick = () => openMode(true);
async function openMode(pulse: boolean) {
  if (fighting || sock || racing) return;
  fighting = true;
  keys.clear();
  buffer.reset();
  try {
    const open = pulse
      ? (await import("./pulse/ui.ts")).openPulse
      : (await import("./fight/ui.ts")).openFight;
    $("garage").hidden = true;
    open(() => {
      fighting = false;
      $("garage").hidden = false;
      keys.clear();
      buffer.reset();
      resize();
    }, renderer);
  } catch (error) {
    fighting = false;
    $("garage").hidden = false;
    console.error(error);
  }
}
const motor = new KartAudio();
let sound = true;
try {
  sound = localStorage.getItem("sun.sound") !== "off";
} catch {}
function refreshSound() {
  for (const id of ["sound", "soundRace"]) {
    const btn = $(id);
    btn.textContent = (sound ? "音效 开" : "音效 关") + (mobile ? "" : " · M");
    btn.setAttribute("aria-pressed", String(sound));
  }
}
function switchSound() {
  sound = !sound;
  if (!sound) motor.stop();
  else if (racing) motor.unlock();
  try {
    localStorage.setItem("sun.sound", sound ? "on" : "off");
  } catch {}
  refreshSound();
}
$("sound").onclick = $("soundRace").onclick = switchSound;
refreshSound();
const pausePanel = $("pausePanel") as HTMLDialogElement;
function pauseSolo() {
  if (
    !racing ||
    sock ||
    pausePanel.open ||
    !$("result").hidden ||
    players[0].time
  )
    return;
  // Keep held driving keys until keyup. Losing focus still clears them.
  buffer.reset();
  motor.stop();
  pad.clear();
  pausePanel.showModal();
}
$("pause").onclick = pauseSolo;
pausePanel.onclose = () => {
  buffer.reset(controls());
  last = simulationTime = performance.now();
  (document.activeElement as HTMLElement)?.blur();
};
document.addEventListener("visibilitychange", () => {
  if (document.hidden) {
    motor.stop();
    if (mobile) releaseDriving();
    pauseSolo();
  }
});
window.onkeydown = (e) => {
  if (fighting) return;
  if (
    e.target.tagName === "INPUT" ||
    document.querySelector("dialog[open]") ||
    !$("result").hidden
  )
    return;
  if (e.code === "KeyM" && !e.repeat) {
    switchSound();
    return;
  }
  if (tour >= 0) {
    if (e.code === "Escape") view(-1);
    if (e.code === "ArrowRight" || e.code === "ArrowLeft")
      view(
        (tour + scenes.length + (e.code === "ArrowRight" ? 1 : -1)) %
          scenes.length,
      );
    return;
  }
  if (racing && !sock && e.code === "Escape") {
    e.preventDefault();
    pauseSolo();
    return;
  }
  if (sock && !racing && e.code === "Space" && !$("lobby").hidden) {
    e.preventDefault();
    if (!e.repeat && !$("start").disabled) $("start").click();
    return;
  }
  if (
    racing &&
    [
      "ControlLeft",
      "ControlRight",
      "ShiftRight",
      "ShiftLeft",
      "Space",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
      "KeyF",
      "KeyR",
    ].includes(e.code)
  )
    e.preventDefault();
  if (racing && tick <= 0) {
    keys.add(e.code);
    buffer.reset(controls());
    return;
  }
  if (!keys.has(e.code)) {
    if (racing) advanceTo(performance.now());
    keys.add(e.code);
    if (racing) buffer.change(controls());
  }
  if (!racing && !sock && !lock.open && e.code.startsWith("Arrow")) {
    e.preventDefault();
    select(
      k +
        ({ ArrowLeft: -1, ArrowRight: 1, ArrowUp: -2, ArrowDown: 2 }[e.code] ??
          0),
    );
  }
  if (e.code === "Space") e.preventDefault();
};
window.onkeyup = (e) => {
  if (fighting) return;
  if (racing && !pausePanel.open && keys.has(e.code))
    advanceTo(performance.now());
  keys.delete(e.code);
  if (racing) buffer.change(controls());
};
function releaseDriving() {
  pad.clear();
  if (mobile) pauseSolo();
  keys.clear();
  buffer.reset();
  if (racing && sock?.readyState === 1) sock.send(JSON.stringify(input()));
}
window.onblur = releaseDriving;
window.addEventListener("focus", () => {
  if (mobile && racing && sock && !$("hud").hidden) buffer.reset(controls());
});
function input() {
  return { ...buffer.next(), seq: ++seq };
}
function controls() {
  const down = (a, b = "") =>
    keys.has(a) || keys.has(b) || pad.held.has(a) || pad.held.has(b);
  return {
    gas:
      rush ||
      down("KeyW", "ArrowUp") ||
      (mobile &&
        !document.hidden &&
        !pad.held.has("coast") &&
        !down("KeyS", "ArrowDown")),
    brake: !rush && down("KeyS", "ArrowDown"),
    turn: +down("KeyD", "ArrowRight") - +down("KeyA", "ArrowLeft"),
    drift: down("ShiftLeft", "ShiftRight") || down("Space"),
    boost: down("KeyJ") || down("ControlLeft", "ControlRight"),
    skill: down("KeyF"),
    reset: down("KeyR"),
  };
}
let personalLap = 0;
let pace: Pace | null = null;
let ghost: T.Group | null = null;
let showGhost = true;
try {
  showGhost = localStorage.getItem("sun.showGhost") !== "off";
} catch {}
const ghostToggle = $("ghostToggle") as HTMLInputElement;
ghostToggle.checked = showGhost;
ghostToggle.onchange = () => {
  showGhost = ghostToggle.checked;
  try {
    localStorage.setItem("sun.showGhost", showGhost ? "on" : "off");
  } catch {}
};
function drawPace(me) {
  const status = $("pace");
  status.hidden = tick < 1;
  if (status.hidden) return;
  if (sock) {
    const rivals = players.filter((p) => p.id !== self && !p.time);
    const other = rivals.sort(
      (a, b) => Math.abs(a.s.d - me.s.d) - Math.abs(b.s.d - me.s.d),
    )[0];
    if (!other) {
      status.classList.remove("behind");
      status.textContent = [...players, ...departed].some(
        (p) => p.time && p.id !== self,
      )
        ? "对手已完赛"
        : departed.length
          ? "对手已退赛 · 可继续完赛"
          : "暂无对手";
      return;
    }
    const diff = Math.round(other.s.d - me.s.d);
    status.textContent =
      "P" +
      other.grid +
      " · " +
      cars[other.car] +
      "　" +
      (diff === 0
        ? "并排"
        : (diff > 0 ? "你落后 " : "你领先 ") + Math.abs(diff) + " m");
    status.classList.toggle("behind", diff > 0);
    return;
  }
  const ref = pace?.at(tick);
  if (ghost) ghost.visible = false;
  status.hidden = !showGhost;
  if (!showGhost) return;
  if (!ref) {
    status.classList.remove("behind");
    status.textContent = "首圈记录中 · 下圈追影子";
    return;
  }
  const gap = ref.d - local.d;
  const diff = Math.round(gap);
  status.classList.toggle("behind", diff > 0);
  status.textContent =
    ref.label +
    "　" +
    (ref.finished
      ? "已过线"
      : diff === 0
        ? "并排"
        : (diff > 0 ? "你落后 " : "你领先 ") + Math.abs(diff) + " m");
  g.beginPath();
  g.arc(...dot(ref.d), 7, 0, Math.PI * 2);
  g.lineWidth = 3;
  g.strokeStyle = "#61fff3";
  g.stroke();
  if (ref.finished || gap < 3 || gap > 100) return;
  if (!ghost) {
    ghost = kart(k);
    ghost.traverse((o) => {
      if (o instanceof T.Mesh) {
        o.material.transparent = true;
        o.material.opacity = 0.42;
        o.material.color.setHex(0x68f8ef);
        if (o.material.emissive) o.material.emissive.setHex(0x134650);
      }
    });
    const flag = new T.Sprite(
      new T.SpriteMaterial({
        map: label("影 子", "#086861"),
        transparent: true,
      }),
    );
    flag.position.y = 3.4;
    flag.scale.set(3, 0.8, 1);
    ghost.add(flag);
    track.add(ghost);
  }
  ghost.visible = true;
  const flag = ghost.children.at(-1);
  const width = Math.max(3, gap * 0.11);
  flag.scale.set(width, width * 0.27, 1);
  flag.position.y = 2.9 + width * 0.16;
  const p = point(ref.d, ref.lane);
  ghost.position.set(p.x, 0, p.z);
  ghost.rotation.y = Math.PI / 2 - p.angle - ref.angle;
}
function removeVehicle(v: T.Group) {
  track.remove(v);
  v.traverse((obj) => {
    if (obj instanceof T.Mesh || obj instanceof T.Sprite) {
      if (obj instanceof T.InstancedMesh) obj.dispose();
      if (obj instanceof T.Mesh) obj.geometry.dispose();
      obj.material.map?.dispose();
      obj.material.dispose();
    }
  });
}
function clearRace() {
  pad.clear();
  motor.stop();
  racing = false;
  $("hud").hidden = $("result").hidden = true;
  if (ghost) removeVehicle(ghost);
  ghost = null;
  pace = null;
  vehicles.forEach(removeVehicle);
  vehicles.clear();
  keys.clear();
  buffer.reset();
  history = [];
  departed = [];
}
$("recordsOpen").onclick = () => showHistory(recordName(), cars);
$("rematch").onclick = () => {
  if ($("result").hidden || !racing) return;
  if (sock) sock.send(JSON.stringify({ rematch: true }));
  else {
    clearRace();
    startSolo();
  }
};
function enterRace() {
  if (sound) motor.unlock();
  (document.activeElement as HTMLElement)?.blur();
  $("lobby").hidden = $("garage").hidden = true;
  $("stats").textContent = "1 / 3 圈";
  $("center").textContent = "";
  $("split").hidden = true;
  $("hud").hidden = false;
  $("pause").hidden = !!sock;
  racing = true;
  pace = sock ? null : new Pace(local, L);
  personalLap = readResults(recordName()).fastest;
  buffer.reset(controls());
  camAngle = undefined;
  camera.fov = 60;
  acc = 0;
  last = simulationTime = performance.now();
}
function prepareTrack() {
  if (track && track !== sunCity && track.userData.course !== course.id) {
    track.traverse((o) => {
      if (o instanceof T.InstancedMesh) o.dispose();
      if (o instanceof T.Mesh) {
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      }
    });
    if (track.background instanceof T.Texture) track.background.dispose();
  }
  if (course.id === 0) track = originalScene();
  else if (track?.userData.course !== course.id) {
    track = scenery(course);
    track.userData.course = course.id;
  }
}
function addKart(p) {
  prepareTrack();
  const v = kart(p.car);
  if (sock && p.id !== self && p.grid) {
    const badge = new T.Sprite(
      new T.SpriteMaterial({
        map: label("P" + p.grid + "  " + cars[p.car], "#112f49"),
        depthTest: false,
      }),
    );
    badge.position.y = 3.35;
    badge.scale.set(3.25, 0.68, 1);
    (v.userData.effects.body ?? v).add(badge);
  }
  vehicles.set(p.id, v);
  track.add(v);
  v.userData.state = { ...p.s };
}
const lock = $("dragonLock") as HTMLDialogElement;
const pinInput = $("dragonPin") as HTMLInputElement;
const unlock = $("lockGo") as HTMLButtonElement;
let pendingCode: string | null = null;
function requestRace(code: string | null) {
  if (sock || racing) return;
  if (fleet[k].kind !== "dragon")
    return code === null ? startSolo() : connect(code);
  pendingCode = code;
  $("pinError").textContent = "";
  pinInput.value = "";
  unlock.disabled = false;
  lock.showModal();
  pinInput.focus();
}
function cancelLock() {
  pinInput.value = "";
  if (sock && lock.open) {
    sock.close();
    sock = null;
  }
  lock.close();
}
$("lockCancel").onclick = cancelLock;
lock.oncancel = (e) => {
  e.preventDefault();
  cancelLock();
};
$("dragonForm").onsubmit = (e) => {
  e.preventDefault();
  if (!/^\d{4}$/.test(pinInput.value) || sock) return;
  unlock.disabled = true;
  $("pinError").textContent = "正在验证…";
  connect(pendingCode, pinInput.value);
  pinInput.value = "";
};
function connect(code: string | null, pin?: string) {
  if (sock) return;
  if (sound) motor.unlock();
  $("error").textContent = "";
  const ws = (sock = new WebSocket(
    (location.protocol === "https:" ? "wss://" : "ws://") +
      location.host +
      "/race",
  ));
  const car = k;
  ws.onopen = () => {
    ws.send(
      JSON.stringify({
        code,
        car,
        track: course.id,
        rush,
        pin,
        solo: code === null,
      }),
    );
    pin = undefined;
  };
  ws.onclose = () => {
    if (sock === ws) {
      sock = null;
      unlock.disabled = false;
      $(lock.open ? "pinError" : "error").textContent =
        "连接已断开，请重新进入";
      $("garage").hidden = false;
      $("hud").hidden = $("lobby").hidden = true;
      clearRace();
    }
  };
  ws.onmessage = (e) => {
    if (sock !== ws) return;
    const m = JSON.parse(e.data);
    if (m.error) {
      unlock.disabled = false;
      $(lock.open ? "pinError" : "error").textContent = m.error;
      if (lock.open) pinInput.focus();
      sock = null;
      ws.close();
      return;
    }
    if (m.solo && code === null) {
      sock = null;
      ws.close();
      lock.close();
      startSolo();
      return;
    }
    if (m.id) {
      if (lock.open) lock.close();
      self = m.id;
      setRush(m.rush === true);
      choose(trackIndex(m.track));
      prepareTrack();
      $("roomTrack").textContent =
        recordName() + "　/　" + course.level + " · 好友房";
      $("room").textContent = "房间 " + m.code;

      return;
    }
    players = m.players;
    departed = m.departed ?? [];
    tick = m.tick;
    if (!m.started) {
      if (racing) clearRace();
      $("garage").hidden = true;
      $("lobby").hidden = false;
      $("names").innerHTML = players
        .map(
          (p, i) =>
            "<p>0" +
            (i + 1) +
            "　" +
            cars[p.car] +
            (p.id === self ? "　· 你" : "") +
            (i === 0 ? "　· 房主" : "") +
            "</p>",
        )
        .join("");
      $("start").disabled = players[0].id !== self;
      $("start").textContent = $("start").disabled ? "等待房主" : "发车";
      return;
    }
    if (!racing) enterRace();
    for (const [id, v] of vehicles)
      if (!players.some((p) => p.id === id)) {
        removeVehicle(v);
        vehicles.delete(id);
      }
    for (const p of players) if (!vehicles.has(p.id)) addKart(p);
    const me = players.find((p) => p.id === self);
    if (me.time && !$("result").hidden)
      updateBoard([...players, ...departed], me, cars);
    history = history.filter((i) => i.seq > me.ack);
    local = { ...me.s };
    if (tick > 0) history.forEach((i) => step(local, i));
  };
}
function startSolo() {
  if (sock || racing) return;
  self = 0;
  tick = -180;
  local = create(0, k, course.id, rush);
  players = [{ id: 0, car: k, s: local, time: 0, laps: [] }];
  addKart(players[0]);
  enterRace();
}
$("solo").onclick = () => requestRace(null);
$("host").onclick = () => requestRace("");
$("enter").onclick = () =>
  /^\d{4}$/.test($("code").value)
    ? requestRace($("code").value)
    : ($("error").textContent = "请输入 4 位房号");
$("start").onclick = () => sock.send('{"start":true}');
const g = $("map").getContext("2d");
const clock = (t) => (t / 60).toFixed(2) + " s";
const selector = $("courses") as HTMLDialogElement;
$("choose").onclick = () => selector.showModal();
function routePath(t: typeof course) {
  const path = new Path2D();
  for (let d = 0; d < t.L; d += 3) path.lineTo(...t.dot(d));
  path.closePath();
  return path;
}
function choose(id: number) {
  course = tracks[id];
  ({ name: trackName, L, finish, point, heading, dot } = course);
  signs = course.id ? course.corners : course.corners.slice(0, 12);
  outline = routePath(course);
  $("trackTitle").textContent = trackName;
  $("visit").textContent = course.id ? "赛道预览 ↗" : "街区预览 ↗";
  $("trackInfo").textContent =
    course.level + "　·　" + (L / 1000).toFixed(2) + " KM　/　3 圈";
  for (const [i, button] of Array.from($("routes").children).entries())
    button.classList.toggle("chosen", i === id);
  try {
    sessionStorage.setItem("sun.course", String(id));
  } catch {}
}
for (const t of tracks) {
  const btn = document.createElement("button");
  btn.innerHTML =
    "<canvas width='412' height='320'></canvas><b>" +
    t.name +
    "</b><small>" +
    t.level +
    " · " +
    (t.L / 1000).toFixed(2) +
    " km</small><span>" +
    t.hint +
    "</span>";
  const ctx = btn.querySelector("canvas").getContext("2d");
  ctx.scale(2, 2);
  ctx.lineWidth = 8;
  ctx.strokeStyle = [
    "#285171",
    "#1792ae",
    "#bd5627",
    "#6f4ac8",
    "#278364",
    "#1260b1",
    "#ae3e46",
  ][t.id];
  ctx.stroke(routePath(t));
  ctx.fillStyle = "#ff4415";
  ctx.beginPath();
  ctx.arc(...t.dot(0), 8, 0, 7);
  ctx.fill();
  btn.onclick = () => {
    choose(t.id);
    selector.close();
  };
  $("routes").append(btn);
}
let preferred = 0;
try {
  preferred = trackIndex(Number(sessionStorage.getItem("sun.course")));
} catch {}
choose(preferred);
const telemetry = new URLSearchParams(location.search).has("telemetry");
$("help").onclick = () =>
  ($(rush ? "rushManual" : "manual") as HTMLDialogElement).showModal();

function instruments() {
  const flying = !!fleet[local.car].flight && local.active > 0;
  const d = (local.d + L) % L;
  const next = signs.find((v) => v.d > d) ?? signs[0];
  const distance = Math.round((next.d - d + L) % L);
  $("next").hidden = tick <= 0 || distance > 180 || local.d >= finish;
  $("next").textContent =
    (next.dir > 0 ? "↱  右弯" : "↰  左弯") + "   " + distance + " m";
  const approach =
    distance < Math.max(34, local.v * 1.15) &&
    distance > 4 &&
    local.v > 12 &&
    !local.slide &&
    !local.contact;
  $("next").classList.toggle("turnNow", approach);
  if (approach)
    $("next").textContent =
      (flying ? "空中转向 " : mobile ? "漂移 + " : "Shift + ") +
      (next.dir > 0 ? "→" : "←") +
      "　" +
      distance +
      " m";
  if (finish - local.d < 180) {
    $("next").hidden = local.d >= finish;
    $("next").textContent = "终点　" + Math.ceil(finish - local.d) + " m";
  }
  const full = local.tanks === 2;
  $("nitro").style.transform =
    "scaleX(" + (full ? 1 : local.charge / 100) + ")";
  $("pct").textContent = full ? "已满" : Math.floor(local.charge) + "%";
  $("bottle1").classList.toggle("ready", local.tanks > 0);
  $("bottle2").classList.toggle("ready", full);
  $("use").textContent = local.boost
    ? "喷射  " + local.boost.toFixed(1) + " s"
    : local.tanks
      ? "Ctrl  使用氮气"
      : flying
        ? "腾飞中"
        : "Shift + 方向  集气";
  $("use").classList.toggle("active", !!(local.tanks || local.boost));
  let prompt = "";
  if (local.resetTimer) prompt = "复位中";
  else if (local.contact) {
    const dir = -local.contact * (local.v < 0 ? -1 : 1);
    prompt = (dir > 0 ? "按 →" : "按 ←") + " 驶离护栏";
  } else if (local.shortcut) prompt = "内线捷径";
  else if (
    tick > 0 &&
    course.cut &&
    course.cut.d - d > 42 &&
    course.cut.d - d < 125 &&
    !local.contact
  )
    prompt = "右侧绿道 · 避开锥桶";
  else if (local.cutTime) prompt = "断位漂移";
  else if (local.flash && local.chain >= 2)
    prompt = local.chain === 2 ? "双喷！" : "连喷 × " + local.chain;
  else if (local.linked) prompt = "短漂 · 回正再按 ↑";
  else if (local.shots === 2) prompt = "双喷就绪 · 点按两次 ↑";
  else if (local.shots)
    prompt = local.chain
      ? "再按 ↑ 续喷"
      : local.gasHeld
        ? "松开 ↑ 再按 · 小喷"
        : "按 ↑ 小喷";
  else if (local.slide) prompt = local.tanks === 2 ? "氮气已满" : "漂移集气";
  else if (local.spray) prompt = "小喷！";
  else if (local.filled) prompt = "氮气 +1";
  else if (local.boost) prompt = "氮气喷射";
  $("remaining").style.transform =
    "scaleX(" + Math.min(1, local.window / 0.68) + ")";
  $("remaining").hidden = !local.shots;
  $("jetCount").hidden =
    !(local.chain || local.shots || local.cutTime) || local.d >= finish;
  $("jetCount").textContent =
    (local.chain ? local.chain + " 喷　" : "") +
    (local.shots
      ? "可喷 " + "◆".repeat(local.shots)
      : local.cutTime
        ? "快速回正"
        : "");
  $("action").hidden = !prompt || local.d >= finish;
  if (mobile && local.shots && !local.contact && !local.flash)
    prompt = pad.held.has("coast")
      ? "松手小喷"
      : local.shots === 2
        ? "双喷 · 点两次松油"
        : "轻点松油 · 小喷";
  const spec = fleet[local.car],
    button = $("ability");
  const label =
    (mobile ? "" : "F · ") +
    spec.skill +
    (local.cooldown ? "\n" + Math.ceil(local.cooldown / 60) + "s" : "");
  if (button.textContent !== label) button.textContent = label;
  button.classList.toggle("cool", local.cooldown > 0);
  button.classList.toggle("live", local.active > 0);
  if (local.feedback && tick > 0) {
    $("action").hidden = false;
    prompt =
      local.hit +
      (local.loss && local.feedback > 15 ? "  −" + local.loss + " km/h" : "");
  }
  if (flying && !local.contact) {
    $("action").hidden = false;
    prompt =
      spec.kind === "dragon"
        ? (local.active <= 36
            ? "即将落地"
            : local.boost
              ? "龙腾 · 氮气冲刺"
              : "龙腾 · 无敌") +
          " " +
          (local.active / 60).toFixed(1) +
          "s"
        : (local.active <= 36
            ? "准备落地"
            : altitude(local) > 1.6
              ? local.boost
                ? "氮气飞越中"
                : "飞越中"
              : "升空中") +
          " · " +
          altitude(local).toFixed(1) +
          " m";
  }
  $("action").classList.toggle("golden", flying && spec.kind === "dragon");
  $("message").textContent = prompt;
  $("launch").hidden = tick > 0;
  if (tick <= 0)
    $("launch").textContent = rush
      ? "狂飙 · 持续加速，漂移后自动小喷"
      : mobile
        ? "自动加速 · 方向 + 漂移"
        : course.name + "　·　按住 ↑ 起步　 Shift + 方向漂移";
  $("action").classList.toggle("hotJet", !!(local.window || local.spray));
  $("action").classList.toggle("wall", !!local.contact);
  $("pulse").classList.toggle("impact", !!local.contact || local.impact > 0);
  $("pulse").style.opacity =
    local.impact > 0
      ? String(local.impact)
      : local.contact
        ? ".82"
        : local.boost
          ? ".95"
          : local.spray
            ? ".55"
            : "0";
}
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
let camAngle: number | undefined;
// Consume elapsed ticks with the previous key state before a transition.
let simulationTime = 0;
function advanceTo(now: number) {
  acc += Math.max(0, Math.min(0.15, (now - simulationTime) / 1000));
  simulationTime = Math.max(simulationTime, now);

  while (acc >= dt) {
    acc -= dt;
    if (!sock) {
      if (!players[0].time && ++tick > 0) {
        step(local, input());
        pace?.record(local, tick);
        recordCrossing(players[0], local.d, L, tick);
      }
    } else if (sock.readyState === 1 && $("result").hidden) {
      const i = input();
      sock.send(JSON.stringify(i));
      if (tick > 0) {
        if (history.length >= 180) {
          sock.close();
          return;
        }
        history.push(i);
        step(local, i);
      }
    }
  }
}
function race(delta) {
  if (!$("result").hidden || pausePanel.open) return;
  advanceTo(performance.now());
  g.clearRect(0, 0, 206, 160);

  g.strokeStyle = "#fff";
  g.lineWidth = 5;
  g.stroke(outline);
  g.beginPath();
  g.arc(...dot(0), 4.5, 0, 7);
  g.fillStyle = "#ffd253";
  g.fill();
  const me = players.find((p) => p.id === self);
  drawPace(me);
  for (const p of players) {
    const v = vehicles.get(p.id),
      s = v.userData.state,
      goal = p.id === self ? local : p.s;
    const mix = 1 - Math.exp(-delta * (p.id === self ? 28 : 14));
    for (const key of ["d", "lane", "yaw", "slip"])
      s[key] += (goal[key] - s[key]) * mix;
    const pos = point(s.d, s.lane);
    v.position.set(pos.x, 0, pos.z);
    v.rotation.y = Math.PI / 2 - pos.angle - s.yaw - s.slip;
    const shock = goal.impact * goal.impact;
    const body = v.userData.effects.body ?? v;
    body.rotation.z = -s.yaw * 0.12 + shock * goal.side * 0.19;
    const flying = !!fleet[goal.car].flight && goal.active > 0;
    const height = altitude(goal);
    body.position.y = height + shock * 0.14;
    const dragon = fleet[goal.car].kind === "dragon";
    v.userData.effects.shimmer?.(
      reduceMotion ? 0 : tick / 60,
      flying,
      false,
      s.yaw,
    );
    if (fleet[goal.car].flight) {
      const shadow = v.userData.effects.shadow;
      body.rotation.x =
        flying && !reduceMotion
          ? 0.11 *
            Math.sin((2 * Math.PI * goal.active) / fleet[goal.car].duration)
          : 0;
      shadow.material.opacity = 1 - height * 0.13;
      body.rotation.z -= height * s.yaw * 0.21;
    }
    const ring = v.userData.effects.ring;
    ring.visible = goal.active > 0;
    if (ring.visible) {
      const spec = fleet[goal.car],
        progress = 1 - goal.active / spec.duration;
      const wave = spec.kind === "pulse" || spec.kind === "drain";
      ring.scale.setScalar(
        wave ? 1 + progress * (spec.kind === "pulse" ? 5 : 8) : 1.54,
      );
      if (dragon)
        ring.scale.setScalar(1.8 + 0.22 * Math.sin(progress * Math.PI * 10));
      ring.material.opacity = wave ? 1 - progress : 0.8;
      ring.position.y = flying
        ? 0.08
        : spec.kind === "guard"
          ? 0.68 + 0.4 * Math.sin(progress * 22)
          : 0.13;
    }
    const effects = v.userData.effects;
    const blazing =
      goal.rush && goal.v > fleet[goal.car].speed && !goal.contact;
    effects.jets.visible =
      !dragon && !!(blazing || flying || goal.boost || goal.spray);
    effects.jets.scale.set(
      goal.boost ? 1.45 : 1,
      1.25,
      goal.boost ? 1.88 + 0.19 * Math.sin(tick) : 1.12,
    );
    if (blazing && !goal.boost && !goal.spray)
      effects.jets.scale.z = 0.58 + Math.min(0.54, (goal.v - 38) / 80);
    if (flying)
      effects.jets.scale.z = (goal.boost ? 2.2 : 1.75) + 0.15 * Math.sin(tick);
    if (goal.flash) effects.jets.scale.z += goal.flash * 3.5;
    effects.jets.children.forEach((m, n) =>
      m.material.color.setHex(
        n % 2
          ? 0xf2ffff
          : goal.boost || flying
            ? 0x00bfff
            : goal.chain >= 2
              ? 0xff3d10
              : 0xff8114,
      ),
    );
    effects.sparks.visible = goal.slide > 0 || !!goal.contact || shock > 0;
    const edge = shock ? goal.side : goal.contact;
    if (effects.sparks.visible)
      for (const spark of effects.sparks.children)
        spark.visible = !edge || spark.position.x * edge < 0;
    effects.sparks.position.x = -edge * 0.1;
    effects.sparks.position.z = shock
      ? 0.9 - 2 * (1 - goal.impact)
      : -0.85 - (tick % 8) * 0.16;
    effects.sparks.scale.y = 1 + shock * 5;
    if (p.id === self) {
      const wanted = heading(s.d + 1.8, 4) + s.yaw * 0.38;
      camAngle ??= wanted;
      const diff = wanted - camAngle;
      camAngle +=
        Math.atan2(Math.sin(diff), Math.cos(diff)) *
        (1 - Math.exp(-delta * 13));
      const a = camAngle;
      camera.position.set(
        pos.x - 7.8 * Math.cos(a),
        4.3 + height * 0.94,
        pos.z - 7.8 * Math.sin(a),
      );
      // Keep the chase camera inside the barriers, including the outside of a bend.
      const rear = point(s.d - 7.8);
      const nx = -Math.sin(rear.angle),
        nz = Math.cos(rear.angle);
      const offset =
        (camera.position.x - rear.x) * nx + (camera.position.z - rear.z) * nz;
      const correction = Math.max(-7.7, Math.min(7.7, offset)) - offset;
      camera.position.x += nx * correction;
      camera.position.z += nz * correction;
      camera.lookAt(
        pos.x + 7 * Math.cos(a),
        (mobile && camera.aspect < 1 ? -0.58 : 1.05) + height * 0.45,
        pos.z + 7 * Math.sin(a),
      );
      camera.fov +=
        (60 +
          Math.max(0, 1 - camera.aspect) * 38 +
          Math.min(85, goal.v) * 0.16 +
          (goal.boost ? 6 : 0) +
          height -
          camera.fov) *
        (1 - Math.exp(-delta * 8));
      if (!reduceMotion && shock > 0)
        camera.translateX(
          goal.side * shock * 0.14 * Math.cos(18 * goal.impact),
        );
      camera.updateProjectionMatrix();
    }
    g.beginPath();
    g.arc(...dot(s.d), 6, 0, 7);
    g.fillStyle = "#20cdff";
    g.fill();
  }
  g.beginPath();
  g.arc(...dot(local.d), 5, 0, 7);
  g.fillStyle = "#ff4620";
  g.fill();
  const entries = [...players, ...departed];
  const ranked = entries.filter((p) => !p.left || p.time);
  const rank = standings(ranked).indexOf(me) + 1;
  if (me.time && $("result").hidden) {
    motor.stop();
    finishRace(me, rank, entries.length, !!sock, recordName(), cars);
    if (sock) updateBoard(entries, me, cars);
    pad.clear();
    $("hud").hidden = true;
  }
  $("stats").textContent =
    (rush
      ? sock
        ? "狂飙 " + rank + "/" + ranked.length + " · "
        : "狂飙　"
      : sock
        ? "第 " + rank + " / " + ranked.length + " 名　·　"
        : "计时赛　") +
    Math.min(3, 1 + Math.floor(Math.max(0, local.d) / L)) +
    " / 3 圈　" +
    clock(me.time || Math.max(0, tick));
  const split = me.laps.at(-1);
  const sinceLine = tick - me.laps.reduce((sum, lap) => sum + lap, 0);
  $("split").hidden = !split || sinceLine > 180;
  if (!$("split").hidden) {
    const best = Math.min(personalLap || Infinity, ...me.laps.slice(0, -1));
    const diff = split - best;
    $("split").textContent =
      "第 " +
      me.laps.length +
      " 圈　" +
      clock(split) +
      (Number.isFinite(best)
        ? "　" + (diff > 0 ? "+" : "") + (diff / 60).toFixed(2) + " s"
        : "");
  }
  const centerMessage = me.time
    ? "完赛  #" + rank + "\n" + clock(me.time)
    : tick <= 0
      ? String(Math.max(1, Math.ceil(-tick / 60)))
      : tick < 53
        ? "GO!"
        : "";
  if ($("center").textContent !== centerMessage)
    $("center").textContent = centerMessage;
  $("km").textContent = String(
    Math.round(me.time ? 0 : Math.abs(local.v) * 3.6),
  );
  instruments();
  if (!me.time) motor.update(local, tick, sound && !document.hidden);
  if (telemetry && !sock)
    window.dispatchEvent(
      new CustomEvent("lap-sample", { detail: { ...local, tick } }),
    );
  renderer.render(track, camera);
}
let scenes = lookouts(course);
let tour = -1;
function view(i: number) {
  tour = i;
  $("garage").hidden = i >= 0;
  $("tour").hidden = i < 0;
  Array.from($("tour").children).forEach((el, n) =>
    el.classList.toggle("chosen", n === i),
  );
}
function openPreview() {
  if (sock || racing || fighting) return;
  prepareTrack();
  scenes = lookouts(course);
  $("tour").replaceChildren();
  scenes.forEach(([title], i) => {
    const b = document.createElement("button");
    b.textContent = title;
    b.onclick = () => view(i);
    $("tour").append(b);
  });
  const back = document.createElement("button");
  back.textContent = "返回车库";
  back.onclick = () => view(-1);
  $("tour").append(back);
  view(0);
}
$("visit").onclick = openPreview;
if (location.hash === "#street") {
  choose(0);
  openPreview();
}
function frame(now) {
  const delta = Math.max(0, Math.min(0.1, (now - last) / 1000));
  last = now;
  if (fighting || !$("lobby").hidden) {
    requestAnimationFrame(frame);
    return;
  }
  if (tour >= 0) {
    const [, from, target] = scenes[tour];
    camera.position.fromArray(from);
    camera.lookAt(new T.Vector3().fromArray(target));
    camera.fov = 57;
    camera.updateProjectionMatrix();
    renderer.render(track, camera);
  } else if (racing) race(delta);
  else {
    camera.fov = 37;
    camera.updateProjectionMatrix();
    const dragon = fleet[k].kind === "dragon";
    const radius = mobile
      ? dragon
        ? Math.max(5.65, 9.28 / camera.aspect)
        : Math.max(6.6, 8.4 / camera.aspect)
      : Math.max(9.55, 14.5 / camera.aspect);
    camera.position.set(0, dragon ? 1.68 : 2.9, radius);
    camera.lookAt(0, dragon ? 1.04 : 0.77, 0);
    const offset = radius * 0.141 * camera.aspect;
    studio.position.x = mobile ? 0 : offset;
    models[k].userData.effects.shimmer?.(
      reduceMotion ? 0 : now / 1000,
      false,
      true,
    );
    models[k].rotation.y = dragon
      ? reduceMotion
        ? 0
        : 0.075 * Math.sin(now / 1800)
      : -0.74 + 0.23 * Math.sin(now / 2400);
    renderer.render(studio, camera);
  }
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
