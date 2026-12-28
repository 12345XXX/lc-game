import { Vector3 } from "three";
import type { WebGLRenderer } from "three";
import { Match, free, staging } from "./game.ts";
import { arena } from "./scene.ts";
import css from "./style.css?inline";

export function openPulse(exit: () => void, renderer: WebGLRenderer) {
  const view = arena(renderer);
  const root = document.createElement("div");
  root.id = "pulseArena";
  root.innerHTML = `<style>${css}</style>
<div class="play" hidden>
<div class="squad"></div><div class="clock"></div><div class="health"></div><div class="ammo"></div>
<div class="cross">＋</div><div class="notice"></div><div class="hurt"></div><div class="bearing">▲</div>
<div class="hint">ESC 暂停　 /　 R 换弹　 /　 M 音效</div></div>
<div class="menu">
<div class="card"><div class="eyebrow">SUN CIRCUIT　 /　 PULSE 01</div>
<h2>冠捷脉冲</h2><div class="details"></div>
<div class="levels"><button>入门</button><button class="on">标准</button><button>挑战</button></div>
<div class="guide">W A S D　移动　　鼠标 / 方向键　瞄准<br>左键 / 空格　发射　　R　换弹　　Esc　菜单</div>
<div class="network"><button class="hostPulse">创建组队房</button><input class="pin" aria-label="射击房号" inputmode="numeric" maxlength="4" placeholder="4 位房号"><button class="joinPulse">加入</button></div>
<div class="status" role="status"></div>
<button class="ready" hidden>准备</button><button class="leave" hidden>离开房间</button>
<button class="start">单人开始　↗</button><button class="back">返回车库</button>
</div><div class="credit">北京 · 太阳宫中路　 /　 街景艺术复原　 © OpenStreetMap contributors</div></div>`;
  document.body.append(root);
  const el = (cls: string) => root.querySelector<HTMLElement>("." + cls)!;
  const buttons = root.querySelectorAll<HTMLButtonElement>(".levels button");
  let level = 1,
    match = new Match(),
    state: "intro" | "play" | "pause" | "end" = "intro";
  buttons.forEach(
    (b, i) =>
      (b.onclick = () => {
        level = i;
        buttons.forEach((o, j) => o.classList.toggle("on", j === i));
      }),
  );
  let socket: WebSocket | undefined,
    team: (Match & { ready: boolean })[] = [],
    slot = -1,
    round = -1,
    ready = false,
    code = "",
    load = false,
    deploy = false;
  const pin = root.querySelector<HTMLInputElement>(".pin");
  const send = (data: object) => {
    if (socket?.readyState === WebSocket.OPEN)
      socket.send(JSON.stringify(data));
  };
  const keys = new Set<string>(),
    events = new AbortController(),
    opts = { signal: events.signal };
  let sound: AudioContext,
    muted = false,
    held = false,
    tap = false,
    locked = false,
    raf = 0,
    last = 0,
    acc = 0,
    notice = 0,
    damage = 0,
    hit = 0,
    bearing = 0;
  const telemetry = new URLSearchParams(location.search).has("telemetry");
  function tone(freq: number, finish: number) {
    if (!sound || muted) return;
    const osc = sound.createOscillator(),
      gain = sound.createGain(),
      t = sound.currentTime;
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(finish, t + 0.12);
    gain.gain.setValueAtTime(0.095, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain).connect(sound.destination);
    osc.start();
    osc.stop(t + 0.17);
  }
  function notify(t: string) {
    notice = 0.68;
    el("notice").textContent = t;
  }
  function menu(next: "intro" | "pause" | "end") {
    state = next;
    held = tap = locked = load = deploy = false;
    keys.clear();
    if (document.pointerLockElement === root) document.exitPointerLock();
    el("play").hidden = true;
    el("menu").hidden = false;
    const end = next === "end",
      pause = next === "pause";
    if (socket && pause)
      send({
        round,
        mask: 0,
        yaw: match.yaw,
        pitch: match.pitch,
        lost: match.lost,
      });
    el("network").hidden = pause || !!socket;
    el("levels").hidden = pause || !!socket;
    el("start").hidden = !!socket && !pause;
    el("ready").hidden = !socket || pause;
    el("leave").hidden = !socket;
    el("status").textContent = "";
    el("hint").textContent = socket
      ? "ESC 菜单　/　R 换弹　/　M 音效"
      : "ESC 暂停　/　R 换弹　/　M 音效";
    el("start").textContent = end
      ? "再来一局　↗"
      : pause
        ? "继续对战　↗"
        : "单人开始　↗";
    root.querySelector("h2").textContent = end
      ? "对战结束"
      : pause
        ? "已暂停"
        : "冠捷脉冲";
    el("details").innerHTML = end
      ? `标记 <b>${match.score}</b>　重启 ${match.lost}　命中率 ${Math.round((100 * match.hits) / Math.max(1, match.shots))}%`
      : socket && pause
        ? "联机计时继续，队友仍在对战。"
        : "45 秒　/　单人或 2–4 人合作对战机器人<br>冠捷大厅出生　·　W 走出大门或 F 快速出场";
  }
  menu("intro");
  function begin(resume: boolean) {
    if (!resume) {
      if (!socket) match = new Match(level);
      notice = damage = hit = 0;
      match.effect = (type, a, b) => {
        view.beam(type, a, b);
        if (type === "damage") {
          damage = 0.45;
          bearing = Math.atan2(b.x - a.x, b.z - a.z);
          tone(154, 43);
          if (match.hp <= 0 || staging(match.player)) notify("系统重启");
        } else if (type === "tag") {
          notify("标记成功　+1");
          hit = 0.2;
          tone(650, 1650);
        } else if (type === "hit") {
          hit = 0.14;
          tone(860, 400);
        } else tone(460, 92);
      };
    }
    state = "play";
    last = performance.now();
    acc = 0;
    el("menu").hidden = true;
    el("play").hidden = false;
    if (window.AudioContext) {
      sound ??= new AudioContext();
      void sound.resume();
    }
    if (document.pointerLockElement !== root) lock();
  }
  function lock() {
    root.requestPointerLock?.()?.catch(() => notify("点击画面锁定 / 拖动瞄准"));
  }
  el("start").onclick = () => begin(state === "pause");
  function disconnect(message = "") {
    const old = socket;
    socket = undefined;
    old?.close();
    team = [];
    el("squad").textContent = "";
    slot = round = -1;
    ready = load = deploy = false;
    match = new Match(level);
    menu("intro");
    el("status").textContent = message;
  }
  function connect(room: string) {
    if (socket) return;
    const ws = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/race",
    );
    socket = ws;
    menu("intro");
    el("ready").hidden = true;
    el("status").textContent = "正在连接…";
    ws.onopen = () => {
      if (ws === socket) send({ mode: "pulse", level, code: room });
    };
    ws.onclose = () => {
      if (ws === socket) disconnect("连接已断开，请重新加入");
    };
    ws.onmessage = (e) => {
      if (ws !== socket) return;
      const data = JSON.parse(e.data);
      if (data.error) return disconnect(data.error);
      if (data.slot !== undefined) {
        slot = data.slot;
        return;
      }
      team = data.players;
      const me = data.players.find((p) => p.slot === slot);
      if (!me) return;
      code = data.code;
      const starting = data.playing && round !== data.round;
      if (starting) {
        match = new Match(me.level, slot);
        round = data.round;
        load = deploy = false;
      }
      const { yaw, pitch } = match,
        reset = match.lost !== me.lost;
      Object.assign(match, me, { bots: data.bots });
      if (!reset && !starting) {
        match.yaw = yaw;
        match.pitch = pitch;
      }
      if (starting) begin(false);
      for (const fx of data.effects) {
        const a = new Vector3().copy(fx.from),
          b = new Vector3().copy(fx.to);
        if (fx.slot === slot) match.effect(fx.type, a, b);
        else view.beam(fx.type, a, b, true);
      }
      const total = data.total;
      el("squad").textContent =
        "房间 " +
        code +
        "　团队 " +
        total +
        " 分　" +
        team
          .map(
            (p) =>
              (p.slot === slot ? "我" : "P" + (p.slot + 1)) + " " + p.score,
          )
          .join(" · ");
      if (data.playing) return;
      ready = me.ready;
      const ended = !me.time;
      menu(ended ? "end" : "intro");
      root.querySelector("h2").textContent = ended
        ? "团队 " + total + " 分"
        : "房间 " + code;
      if (!ended)
        el("details").textContent =
          "合作标记　/　" +
          ["入门", "标准", "挑战"][me.level] +
          "　/　" +
          team.length +
          " 人 · 最多 4 人";
      el("status").textContent =
        "房号 " +
        code +
        "　" +
        team
          .map(
            (p) =>
              (p.slot === slot ? "我" : "P" + (p.slot + 1)) +
              (p.ready ? " ✓" : " …"),
          )
          .join("　") +
        "　" +
        (team.length < 2 ? "等待队友" : "全员准备后开局");
      el("ready").textContent = ready
        ? "取消准备"
        : ended
          ? "准备重赛"
          : "准备";
    };
  }
  el("ready").onclick = () => send({ ready: !ready });
  el("leave").onclick = () => disconnect();
  el("hostPulse").onclick = () => connect("");
  el("joinPulse").onclick = () => {
    if (!/^\d{4}$/.test(pin.value)) {
      el("status").textContent = "请输入 4 位射击房号";
      return;
    }
    connect(pin.value);
  };
  pin.onkeydown = (e) => {
    if (e.key === "Enter") el("joinPulse").click();
  };

  el("back").onclick = () => {
    const old = socket;
    socket = undefined;
    old?.close();
    cancelAnimationFrame(raf);
    events.abort();
    if (document.pointerLockElement === root) document.exitPointerLock();
    void sound?.close();
    root.remove();
    view.dispose();
    exit();
  };
  document.addEventListener(
    "pointerlockchange",
    () => {
      if (document.pointerLockElement === root) {
        if (state !== "play") document.exitPointerLock();
        else locked = true;
      } else if (locked && state === "play") menu("pause");
    },
    opts,
  );
  window.addEventListener(
    "blur",
    () => {
      if (state === "play") menu("pause");
    },
    opts,
  );
  window.addEventListener(
    "keydown",
    (e) => {
      if (state !== "play") return;
      e.preventDefault();
      keys.add(e.code);
      if (e.code === "Escape" || e.code === "KeyP") menu("pause");
      if (e.code === "KeyR" && !e.repeat) {
        if (socket) load = true;
        else match.load();
        tone(180, 380);
      }
      if (e.code === "KeyF" && staging(match.player)) {
        if (socket) {
          deploy = true;
          match.yaw = match.pitch = 0;
        } else match.deploy();
      }
      if (e.code === "KeyM" && !e.repeat) {
        muted = !muted;
        notify(muted ? "已静音" : "音效开启");
      }
      if (e.code === "Space" && !e.repeat) tap = true;
    },
    opts,
  );
  window.addEventListener("keyup", (e) => keys.delete(e.code), opts);
  root.onmousedown = (e) => {
    if (state === "play" && !e.button) {
      if (!locked) lock();
      held = tap = true;
    }
  };
  window.addEventListener("mouseup", () => (held = false), opts);
  window.addEventListener(
    "mousemove",
    (e) => {
      if (state !== "play" || (!locked && !e.buttons)) return;
      match.yaw -= e.movementX * 0.0023;
      match.pitch = Math.max(
        -1.35,
        Math.min(1.35, match.pitch - e.movementY * 0.0023),
      );
    },
    opts,
  );
  function frame(now: number) {
    const dt = Math.min(0.25, Math.max(0, (now - last) / 1000));
    last = now;
    if (state === "play") {
      acc += dt;
      if (socket) {
        const axis = (a: string, b: string) => +keys.has(a) - +keys.has(b);
        match.yaw += axis("ArrowLeft", "ArrowRight") * dt * 2.52;
        match.pitch = Math.max(
          -1.35,
          Math.min(
            1.35,
            match.pitch + axis("ArrowUp", "ArrowDown") * dt * 1.68,
          ),
        );
        if (acc >= 1 / 30 || tap || load || deploy) {
          const mask = ["KeyW", "KeyA", "KeyS", "KeyD"].reduce(
            (v, k, i) => v + (keys.has(k) ? 1 << i : 0),
            0,
          );
          send({
            round,
            mask,
            load,
            deploy,
            tap,
            fire: held || keys.has("Space"),
            yaw: match.yaw,
            pitch: match.pitch,
            lost: match.lost,
          });
          acc = 0;
          tap = load = deploy = false;
        }
      } else
        while (acc >= 1 / 60) {
          match.tick(keys, tap || held || keys.has("Space"));
          tap = false;
          acc -= 1 / 60;
        }
      const m = match;
      el("clock").textContent =
        `标记　${m.score}　　 00:${String(Math.ceil(m.time)).padStart(2, "0")}　　 重启　${m.lost}`;
      el("health").innerHTML =
        `护盾　<b>${m.hp}</b><div style="width:${m.hp}%"></div>`;
      el("ammo").innerHTML = m.reload
        ? "换弹中　" + m.reload.toFixed(1)
        : `<b>${m.ammo}</b>　/　16`;
      el("hurt").style.opacity = String(Math.max(0, (damage -= dt) * 3));
      el("bearing").style.opacity = String(
        Math.min(1, Math.max(0, damage * 5)),
      );
      el("bearing").style.transform =
        "translate(-50%,-50%) rotate(" + (m.yaw - bearing) + "rad)";
      el("cross").textContent = (hit -= dt) > 0 ? "✕" : "＋";
      if ((notice -= dt) <= 0)
        el("notice").textContent = staging(m.player)
          ? "W 走出大厅　/　F 快速出场"
          : m.shield
            ? "出生保护　" + m.shield.toFixed(1)
            : "";
      if (telemetry)
        window.dispatchEvent(
          new CustomEvent("pulse-sample", {
            detail: {
              time: m.time,
              score: m.score,
              hits: m.hits,
              lost: m.lost,
              hp: m.hp,
              ammo: m.ammo,
              valid: free(m.player),
              slot,
              round,
              team: team.map((p) => ({
                slot: p.slot,
                player: { ...p.player },
                score: p.score,
              })),
              shots: m.shots,
              player: { ...m.player },
              yaw: m.yaw,
              bots: m.bots.map((b) => [b.x, b.z, b.seen, b.wait, free(b)]),
              memory: { ...renderer.info.memory },
            },
          }),
        );
      if (!m.time) menu("end");
    }
    view.draw(match, dt, state === "intro", team);
    raf = requestAnimationFrame(frame);
  }
  frame(performance.now());
}
