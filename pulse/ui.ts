import type { WebGLRenderer } from "three";
import { Match, free } from "./game.ts";
import { arena } from "./scene.ts";
import css from "./style.css?inline";

export function openPulse(exit: () => void, renderer: WebGLRenderer) {
  const view = arena(renderer);
  const root = document.createElement("div");
  root.id = "pulseArena";
  root.innerHTML = `<style>${css}</style>
<div class="play" hidden>
<div class="clock"></div><div class="health"></div><div class="ammo"></div>
<div class="cross">＋</div><div class="notice"></div><div class="hurt"></div><div class="bearing">▲</div>
<div class="hint">ESC 暂停　 /　 R 换弹　 /　 M 音效</div></div>
<div class="menu">
<div class="card"><div class="eyebrow">SUN CIRCUIT　 /　 PULSE 01</div>
<h2>冠捷脉冲</h2><div class="details"></div>
<div class="levels"><button>入门</button><button class="on">标准</button><button>挑战</button></div>
<div class="guide">W A S D　移动　　鼠标 / 方向键　瞄准<br>左键 / 空格　发射　　R　换弹　　Esc　暂停</div>
<button class="start">开始对战　↗</button><button class="back">返回车库</button>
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
    held = tap = locked = false;
    keys.clear();
    if (document.pointerLockElement === root) document.exitPointerLock();
    el("play").hidden = true;
    el("menu").hidden = false;
    const end = next === "end",
      pause = next === "pause";
    el("levels").hidden = pause;
    el("start").textContent = end
      ? "再来一局　↗"
      : pause
        ? "继续对战　↗"
        : "开始对战　↗";
    root.querySelector("h2").textContent = end
      ? "对战结束"
      : pause
        ? "已暂停"
        : "冠捷脉冲";
    el("details").innerHTML = end
      ? `标记 <b>${match.score}</b>　重启 ${match.lost}　命中率 ${Math.round((100 * match.hits) / Math.max(1, match.shots))}%`
      : "45 秒个人赛　 /　 4 台巡逻机器人<br>累计命中同一机器人 3 次，获得 1 分。";
  }
  menu("intro");
  el("start").onclick = () => {
    if (state !== "pause") {
      match = new Match(level);
      notice = damage = hit = 0;
      match.effect = (type, a, b) => {
        view.beam(type, a, b);
        if (type === "damage") {
          damage = 0.45;
          bearing = Math.atan2(b.x - a.x, b.z - a.z);
          tone(154, 43);
          if (match.shield === 0 && match.hp <= 0) notify("系统重启");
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
    root.requestPointerLock?.()?.catch(() => notify("拖动鼠标瞄准 / 空格发射"));
  };
  el("back").onclick = () => {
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
        match.load();
        tone(180, 380);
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
    if (state === "play" && !e.button) held = tap = true;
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
        el("notice").textContent = m.shield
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
    view.draw(match, dt, state === "intro");
    raf = requestAnimationFrame(frame);
  }
  frame(performance.now());
}
