import { FightAudio } from "./audio.ts";
import style from "./style.css?inline";
import {
  roster,
  match,
  step,
  cpu,
  fighter,
  codes,
  commands,
  SPECIAL,
  A,
  S,
  D,
  SUPER,
  title,
  type Game,
} from "./game.ts";
import { drawFighter, scene } from "./art.ts";
export function openFight(exit: () => void) {
  const shell = document.createElement("div");
  shell.id = "fight-mode";
  document.body.append(shell);
  const root = shell.attachShadow({ mode: "open" });
  root.innerHTML = "<style>" + style + '</style><div id="screen"></div>';
  const $ = (id: string) => root.getElementById(id)!;
  const screen = $("screen");
  const resize = () =>
    (screen.style.transform =
      "translate(-50%,-50%) scale(" +
      Math.min(innerWidth / 1280, innerHeight / 720) +
      ")");
  resize();
  const stop = new AbortController(),
    opt = { signal: stop.signal };
  window.addEventListener("resize", resize, opt);
  let confirmed = false,
    quiet = matchMedia("(prefers-reduced-motion: reduce)").matches,
    beforeMenu = false;
  let g: Game,
    team = [0, 6, 7],
    slot = 0,
    view = 0,
    mode = "",
    socket: WebSocket,
    side = 0,
    seq = 0,
    pending: number[][] = [],
    ctx: CanvasRenderingContext2D,
    held = 0,
    edges = 0,
    paused = false,
    boxes = false,
    frame = 0,
    stepOnce = false,
    reverse = false,
    guard = false,
    last = performance.now(),
    acc = 0,
    over = false,
    anim = 0;
  const sound = new FightAudio();
  let record = false,
    tape: number[] = [],
    play = 0;
  function closeNet() {
    const old = socket;
    socket = null;
    old?.close();
    pending = [];
    seq = 0;
    side = 0;
  }
  function leave() {
    cancelAnimationFrame(anim);
    stop.abort();
    closeNet();
    sound.close();
    shell.remove();
    exit();
  }
  function resetKeys() {
    edges = held = 0;
  }
  window.addEventListener("blur", resetKeys, opt);
  function choose() {
    closeNet();
    mode = "";
    resetKeys();
    paused = false;
    over = false;
    g = null;
    view = team[slot];
    screen.innerHTML = `<div id="select"><header><b><em>///</em> SUN CIRCUIT　<small>太阳宫街赛　 /　格斗模式</small></b><button id="back">← 返回车库</button></header>
<div id="pick"><div><div class="row"><h1>组建战队</h1><small>TEAM SELECT　/　3 VS 3</small></div><div id="cards"></div>
<div class="order" id="order"></div><p style="color:#aeb9d3;font-size:15px">点出场位换人　·　点右侧招式直接试招</p></div>
<div><div id="hero"><canvas width="490" height="466" id="avatar"></canvas><div id="bio"></div></div>
<div class="row" id="actions"><button id="lab">训练场</button><button class="primary" id="cpu">人机对战 ↗</button><button id="hostFight">开房</button><input id="pin" placeholder="4 位房号" maxlength="4" inputmode="numeric"><button id="joinFight">加入</button></div>
<div id="status"></div></div></div></div>`;
    $("back").onclick = leave;
    $("cards").innerHTML = roster
      .map(
        (r, i) =>
          `<button class="card" style="--c:${r.color}" data-id="${i}"><canvas width="155" height="134"></canvas><span>${r.name}</span><i></i></button>`,
      )
      .join("");
    root.querySelectorAll<HTMLButtonElement>(".card").forEach((el, i) => {
      el.onclick = () => {
        if (socket) return;
        const j = team.indexOf(i);
        if (j >= 0) team[j] = team[slot];
        team[slot] = view = i;
        sound.click(520);
        refresh();
      };
    });
    $("lab").onclick = () => start("lab");
    $("cpu").onclick = () => start("cpu");
    $("hostFight").onclick = () => online("");
    $("joinFight").onclick = () => {
      const v = ($("pin") as HTMLInputElement).value;
      if (/^\d{4}$/.test(v)) online(v);
      else $("status").textContent = "请输入四位房号";
    };
    refresh();
  }
  function list(id: number, preview = true) {
    const tag = preview ? "button" : "div";
    return roster[id].moves
      .map(
        (m, i) =>
          `<${tag} class="skill" data-skill="${i}"><kbd>${["P", "A", "S", "D", "空格"][i]}</kbd><span>${commands[i]}</span><b>${m}</b></${tag}>`,
      )
      .join("");
  }
  function refresh() {
    const r = roster[view];
    $("hero").style.setProperty("--c", r.color);
    $("bio").innerHTML =
      `<small>0${view + 1}　/　${r.tag}</small><h1>${r.name}</h1><strong>${r.job}　·　${r.style}</strong><div id="moves">${list(view)}</div><p>${r.tip}</p>`;
    root
      .querySelectorAll<HTMLButtonElement>("#moves button")
      .forEach((button, i) => {
        button.title = "点击进入训练场试招";
        button.onclick = () => {
          if (socket) return;
          start("lab");
          // Use the usual input pipeline, with a reachable dummy for close attacks.
          g.p[1].x =
            g.p[0].x +
            (i === 4 && [0, 2, 6, 8].includes(view)
              ? 380
              : i === 1 && view === 2
                ? 220
                : 93);
          edges = [SPECIAL, A, S, D, SUPER][i];
        };
      });
    $("order").innerHTML = team
      .map(
        (id, i) =>
          `<button class="${i === slot ? "current" : ""}"><i>0${i + 1}</i>${roster[id].name}</button>`,
      )
      .join("");
    root.querySelectorAll<HTMLButtonElement>("#order button").forEach(
      (el, i) =>
        (el.onclick = () => {
          if (!socket) {
            slot = i;
            view = team[i];
            refresh();
          }
        }),
    );
    root.querySelectorAll<HTMLElement>(".card").forEach((el, i) => {
      el.classList.toggle("on", view === i);
      el.querySelector("i").textContent = team.includes(i)
        ? String(team.indexOf(i) + 1)
        : "";
      el.querySelector("i").hidden = !team.includes(i);
    });
  }
  function online(pin: string) {
    sound.unlock();
    if (socket) {
      closeNet();
      $("hostFight").textContent = "开房";
      $("status").textContent = "";
      return;
    }
    const ws = (socket = new WebSocket(
      (location.protocol === "https:" ? "wss://" : "ws://") +
        location.host +
        "/race",
    ));
    $("status").textContent = "正在连接…";
    ws.onopen = () =>
      ws.send(JSON.stringify({ mode: "fight", team, code: pin }));
    let why = "";
    ws.onmessage = (e) => {
      if (ws !== socket) return;
      const m = JSON.parse(e.data);
      if (m.error) {
        why = m.error;
        ws.close();
        return;
      }
      if (m.code) {
        side = m.side;
        $("hostFight").textContent = "取消";
        $("status").textContent =
          "格斗房 " + m.code + "　等待对手加入后自动开始";
        return;
      }
      if (!m.game) return;
      if (mode !== "online") start("online");
      g = m.game;
      confirmed = g.winner >= 0;
      sound.observe(g);
      pending = pending.filter(([n]) => n > m.ack);
      for (const [, k] of pending) {
        const inputs = g.p.map((p) => p.prev);
        inputs[side] = k;
        step(g, inputs);
      }
    };
    ws.onclose = () => {
      if (socket !== ws) return;
      if (mode === "online" && !over) {
        choose();
        $("status").textContent = "连接已断开，已返回选人";
      } else if (!mode) {
        closeNet();
        $("status").textContent = why || "连接失败";
        $("hostFight").textContent = "开房";
      }
    };
  }
  function start(which: string) {
    if (which !== "online") closeNet();
    confirmed = false;
    sound.reset();
    lastRound = 0;
    mode = which;
    paused = boxes = reverse = over = stepOnce = record = guard = false;
    tape = [];
    play = 0;
    resetKeys();
    acc = 0;
    const lab = mode === "lab",
      opp = roster.map((_, i) => i).filter((i) => !team.includes(i));
    const offset = Math.floor(Math.random() * opp.length);
    g = match(
      lab ? [view] : team,
      lab ? [opp[0]] : [0, 1, 2].map((n) => opp[(offset + n) % opp.length]),
      lab,
    );
    if (lab) {
      g.p[0].x = 510;
      g.p[1].x = 770;
      g.p[0].energy = 300;
    }
    screen.innerHTML = `<canvas id="arena" width="1280" height="720"></canvas><div class="top"><div id="p0" class="player"></div><div id="timer"></div><div id="p1" class="player right"></div></div><div id="banner"></div><div id="readout" hidden></div>
<div id="tools"><div><div class="keys">方向键 移动 / 跳蹲　后退 防御　J K 轻拳腿　U I 重拳腿　L 翻滚　O 投</div><div class="keys" id="quick"></div></div><div class="row">${lab ? '<button id="dummy">木桩</button><button id="box">判定框</button><button id="flip">换边</button><button id="pause">暂停</button><button id="next">单帧</button><button id="reset">重置</button>' : '<button id="audio">音效</button>'}<button id="help">招式</button><button id="quit">选人</button></div></div>`;
    ctx = ($("arena") as HTMLCanvasElement).getContext("2d");
    $("quit").onclick = choose;
    $("help").onclick = menu;
    if (lab) {
      $("dummy").onclick = () => {
        guard = !guard;
        $("dummy").textContent = guard ? "防御中" : "木桩";
      };
      $("box").onclick = () => (boxes = !boxes);
      $("flip").onclick = () => {
        reverse = !reverse;
        resetLab();
      };
      $("reset").onclick = resetLab;
      $("pause").onclick = () => {
        paused = !paused;
        $("pause").textContent = paused ? "继续" : "暂停";
      };
      $("next").onclick = () => {
        paused = stepOnce = true;
        $("pause").textContent = "继续";
      };
    } else
      $("audio").onclick = () => {
        sound.muted = !sound.muted;
        sound.unlock();
        $("audio").textContent = sound.muted ? "已静音" : "音效";
      };
    if ($("audio")) $("audio").textContent = sound.muted ? "已静音" : "音效";
    sound.click(400);
  }
  function resetLab() {
    sound.reset();
    lastRound = 0;
    g = match([view], [g.p[1].id], true);
    g.p[0].x = reverse ? 770 : 510;
    g.p[1].x = 1280 - g.p[0].x;
    g.p[0].dir = reverse ? -1 : 1;
    g.p[1].dir = -g.p[0].dir;
    g.p[0].energy = 300;
    resetKeys();
  }
  function menu() {
    if ($("modal")) {
      $("modal").remove();
      paused = beforeMenu;
      return;
    }
    resetKeys();
    beforeMenu = paused;
    paused = mode !== "online";
    const id = g.p[side].id;
    screen.insertAdjacentHTML(
      "beforeend",
      `<div id="modal"><div class="sheet"><h1>${roster[id].name}　/　招式</h1>${list(id, false)}<p>${roster[id].tip} 大招消耗两格气。方向按面朝右标注，换边后左右互换。</p><p>站立、蹲下、空中各有四种拳腿。轻击命中接重击，再接必杀。按住后退站防，斜下后蹲防。双击方向冲刺。J+K 翻滚，近身 →+U+I 投或拆投。</p>${mode === "lab" ? "<p>R 重置　B 判定框　N 单帧　V 录制 / 停止录制自己的动作　C 假人循环回放 / 停止</p>" : ""}<div class="row"><button id="home">回车库</button><button id="motion"></button><button id="mute"></button><button id="resume" class="primary">${mode === "online" ? "联机未暂停 · 关闭" : "继续　Esc"}</button></div></div></div>`,
    );
    $("home").onclick = leave;
    $("resume").onclick = menu;
    const settings = () => {
      $("mute").textContent = sound.muted ? "音效关" : "音效开";
      $("motion").textContent = quiet ? "固定镜头" : "动态镜头";
      if ($("audio")) $("audio").textContent = sound.muted ? "已静音" : "音效";
    };
    $("motion").onclick = () => {
      quiet = !quiet;
      settings();
    };
    $("mute").onclick = () => {
      sound.muted = !sound.muted;
      sound.unlock();
      settings();
    };
    settings();
  }
  function scorecard() {
    return (
      '<div class="scores"><div><b>回合</b><b>我方 · 剩余血量</b><b>对手 · 剩余血量</b><b>我的最高连击</b></div>' +
      g.results
        .map((round, n) => {
          const l = round[side],
            r = round[1 - side];
          const name = (p: typeof l, win: boolean) =>
            `<span class="${win ? "gold" : ""}">${roster[p.id].name} · ${p.hp}</span>`;
          return `<div><i>0${n + 1}</i>${name(l, l.hp > r.hp)}${name(r, r.hp > l.hp)}<span>${l.best} HIT</span></div>`;
        })
        .join("") +
      "</div>"
    );
  }
  function result() {
    over = true;
    $("modal")?.remove();
    screen.insertAdjacentHTML(
      "beforeend",
      `<div id="modal"><div class="sheet"><small>FINAL RESULT　/　${g.round} 回合</small><h1 style="margin:18px 0 32px">${g.winner === 2 ? "平局" : g.winner === side ? "胜利！" : "惜败"}　${g.winner === 2 ? "" : roster[g.p[g.winner].id].name}</h1>${scorecard()}<div class="row"><button id="home">返回车库</button><button id="selectAgain">重新选人</button>${mode === "cpu" ? '<button class="primary" id="retry">再战一局</button>' : ""}</div></div></div>`,
    );
    $("home").onclick = leave;
    $("selectAgain").onclick = choose;
    if ($("retry")) $("retry").onclick = () => start("cpu");
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (root.activeElement?.tagName === "INPUT") {
        if (e.code === "Enter") $("joinFight").click();
        return;
      }
      if (e.code === "Escape" && !e.repeat) {
        if (!mode) leave();
        else if (over) choose();
        else menu();
        return;
      }
      if (!mode || $("modal")) return;
      if (mode === "lab" && !e.repeat) {
        const btn = { KeyB: "box", KeyR: "reset", KeyN: "next" }[e.code];
        if (btn) $(btn).click();
        if (e.code === "KeyV") {
          record = !record;
          play = 0;
          if (record) tape = [];
        }
        if (e.code === "KeyC") {
          record = false;
          play = play ? 0 : tape.length ? 1 : 0;
        }
      }
      const bit = codes.indexOf(e.code);
      if (bit < 0) return;
      e.preventDefault();
      if (!e.repeat) {
        held |= 1 << bit;
        edges |= 1 << bit;
      }
    },
    opt,
  );
  window.addEventListener(
    "keyup",
    (e) => {
      const bit = codes.indexOf(e.code);
      if (bit >= 0) held &= ~(1 << bit);
    },
    opt,
  );
  function update() {
    let k = held | edges;
    edges = 0;

    if (mode === "online") {
      if (g.winner >= 0) return;
      if (socket.readyState !== 1) return;
      socket.send(JSON.stringify({ seq: ++seq, key: k }));
      pending.push([seq, k]);
      if (pending.length > 30) pending.shift();
      const inputs = g.p.map((p) => p.prev);
      inputs[side] = k;
      step(g, inputs);
    } else {
      if (record) {
        tape.push(k);
        if (tape.length === 600) record = false;
      }
      let enemy =
        mode === "cpu" ? cpu(g) : guard ? (g.p[1].dir > 0 ? 1 : 2) : 0;
      if (play) {
        const b = tape[(play++ - 1) % tape.length];
        enemy = (b & ~3) | ((b & 1) << 1) | ((b & 2) >> 1);
      }
      step(g, [k, enemy]);
    }
    sound.observe(g, mode !== "online");
  }
  function html(id: string, value: string) {
    const el = $(id);
    if (el.dataset.v !== value) {
      el.innerHTML = value;
      el.dataset.v = value;
    }
  }
  let lastRound = 0;
  const delayed = [1000, 1000];
  function hud() {
    if (g.round !== lastRound) {
      delayed[0] = g.p[0].hp;
      delayed[1] = g.p[1].hp;
      lastRound = g.round;
    }

    g.p.forEach((p, i) => {
      if (!g.freeze && !paused && g.tick - g.impact.at > 10)
        delayed[i] = Math.max(p.hp, delayed[i] - 12);
      const r = roster[p.id],
        tag =
          i === side
            ? "YOU"
            : mode === "cpu"
              ? "CPU"
              : mode === "lab"
                ? "训练"
                : "对手";
      html(
        "p" + i,
        `<div class="row"><b>${r.name} <small style="color:white">${tag}</small></b><span class="tag">${
          g.teams[i]
            .slice(1)
            .map((n) => roster[n].name)
            .join("　/　") || (g.training ? "自由练习" : "最后一人")
        }</span></div><div class="bar"><i style="width:${Math.max(delayed[i], p.hp) / 10}%"></i><div style="width:${p.hp / 10}%;--c:${r.color}"></div></div><div class="row"><div class="meter ${p.energy >= 200 ? "charged" : ""}" style="--e:${p.energy / 3}%"></div><b style="font-size:15px">${p.hp} HP</b></div><div class="call">${p.combo > 1 ? p.combo + " HIT · " + p.comboDamage + "　" : ""}${p.callTime ? p.call : ""}</div>`,
      );
    });
    html(
      "timer",
      (g.training ? "∞" : String(Math.ceil(g.time / 60))) +
        "<small>ROUND " +
        g.round +
        "</small>",
    );
    html(
      "banner",
      g.ko
        ? "K.O."
        : g.pause
          ? g.pause < 25
            ? "开战！"
            : "ROUND " + g.round
          : "",
    );
    html(
      "quick",
      roster[g.p[side].id].moves
        .map(
          (m, i) =>
            `<kbd class="${i === 4 ? "gold" : ""}">${["P", "A", "S", "D", "空格"][i]}</kbd>${m}`,
        )
        .join(""),
    );
    const p = g.p[0];
    $("readout").hidden = mode !== "lab";
    if (g.training)
      html(
        "readout",
        `${title(p.id, p.move) || (p.y ? "跳跃" : p.guard ? "防御" : p.low ? "蹲下" : p.walk ? "移动" : "待机")}　${p.move >= 0 ? p.t + "/" + p.end + " F" : ""}　${p.history
          .filter((d, i, h) => d !== 5 && d !== h[i - 1])
          .map((n) => "·↙↓↘←·→↖↑↗"[n])
          .join(
            " ",
          )}　${record ? "录制 " + tape.length : play ? "假人回放" : ""}`,
      );
  }
  function loop(now: number) {
    const dt = Math.max(0, Math.min(0.12, (now - last) / 1000));
    last = now;
    if (!mode) {
      const draw = (cv: HTMLCanvasElement, i: number, big: boolean) => {
        const c = cv.getContext("2d");
        c.clearRect(0, 0, cv.width, cv.height);
        drawFighter(
          c,
          { ...fighter(i), x: big ? 207 : 68, y: big ? 112 : 548 - 316 },
          frame * 0.64,
          big ? 1.66 : 1.28,
        );
      };
      root
        .querySelectorAll<HTMLCanvasElement>(".card canvas")
        .forEach((cv, i) => draw(cv, i, false));
      draw($("avatar") as HTMLCanvasElement, view, true);
    } else if (!over) {
      if (stepOnce) {
        update();
        stepOnce = false;
      } else if (!paused) {
        acc += dt * 60;
        while (acc >= 1) {
          update();
          acc--;
        }
      }
      scene(ctx, g, boxes, quiet);
      hud();
      if (location.search.includes("telemetry"))
        window.dispatchEvent(
          new CustomEvent("fight-sample", { detail: structuredClone(g) }),
        );
      if (g.winner >= 0 && (mode !== "online" || confirmed)) result();
    }
    frame++;
    anim = requestAnimationFrame(loop);
  }
  choose();
  anim = requestAnimationFrame(loop);
}
