import {
  readResults,
  saveResult,
  standings,
  type Result,
  type Timing,
} from "./results.ts";

type Entry = Timing & {
  id: number;
  car: number;
  s: { d: number };
  grid?: number;
  left?: boolean;
  ready?: boolean;
};
const el = (id: string) => document.getElementById(id);
const clock = (ticks: number) => {
  const cs = Math.round((ticks * 100) / 60);
  return (
    Math.floor(cs / 6000) +
    ":" +
    String(Math.floor(cs / 100) % 60).padStart(2, "0") +
    "." +
    String(cs % 100).padStart(2, "0")
  );
};
function row(...cells: string[]) {
  const r = document.createElement("div");
  r.className = "scoreRow";
  for (const cell of cells) {
    const span = document.createElement("span");
    span.textContent = cell;
    r.append(span);
  }
  return r;
}
function personal(best: Result | null, fastest: number, cars: string[]) {
  return best
    ? "最佳总成绩 " +
        clock(best.time) +
        " · " +
        cars[best.car] +
        "　最快圈 " +
        clock(fastest)
    : "完成三圈后，成绩会保存在此浏览器。";
}
export function showHistory(track: string, cars: string[]) {
  const { best, fastest, recent } = readResults(track);
  el("recordTitle").textContent = track + " · 最近 " + recent.length + " 场";
  el("personal").textContent = personal(best, fastest, cars);
  el("log").replaceChildren(
    ...recent.map((r) => {
      const item = document.createElement("details");
      const title = document.createElement("summary");
      title.textContent =
        new Date(r.date).toLocaleString("zh-CN") +
        "　" +
        cars[r.car] +
        "　" +
        (r.online ? "#" + r.rank + "/" + r.field : "单人") +
        "　" +
        clock(r.time);
      item.append(title, row(...r.laps.map(clock)));
      return item;
    }),
  );
  (el("records") as HTMLDialogElement).showModal();
}
export function finishRace(
  me: Entry,
  rank: number,
  field: number,
  online: boolean,
  track: string,
  cars: string[],
) {
  const { archive, pb, saved } = saveResult({
    track,
    car: me.car,
    date: Date.now(),
    time: me.time,
    laps: me.laps,
    rank,
    field,
    online,
  });
  el("eventName").textContent =
    track + "　/　" + cars[me.car] + "　·　" + (online ? "好友房" : "单人");
  el("total").textContent = clock(me.time);
  el("place").textContent = online
    ? "第 " + rank + " / " + field + " 名"
    : "三圈完赛";
  el("badge").textContent = !saved
    ? "浏览器未能保存成绩"
    : pb
      ? "新个人最佳"
      : "距最佳 +" + ((me.time - archive.best.time) / 60).toFixed(2) + " 秒";
  el("splits").replaceChildren(
    ...me.laps.map((t, i) => {
      const part = row("LAP 0" + (i + 1), clock(t));
      if (t === Math.min(...me.laps)) part.classList.add("quick");
      return part;
    }),
  );
  el("benchmark").textContent = personal(archive.best, archive.fastest, cars);
  el("rematch").textContent = online ? "准备再赛" : "再跑一次";
  (el("rematch") as HTMLButtonElement).disabled = false;
  el("result").hidden = false;
}
export function updateBoard(entries: Entry[], me: Entry, cars: string[]) {
  const button = el("rematch") as HTMLButtonElement;
  if (me.ready) {
    button.disabled = true;
    button.textContent =
      "等待好友 " +
      entries.filter((p) => p.ready).length +
      "/" +
      entries.filter((p) => !p.left).length;
  }
  el("board").replaceChildren(
    ...standings(entries).map((p, i) => {
      const r = row(
        p.left && !p.time ? "—" : "#" + (i + 1),
        (p.grid ? "P" + p.grid + "　" : "") +
          cars[p.car] +
          (p.id === me.id ? " · 你" : ""),
        p.ready ? "已准备" : p.left ? "已离开" : "",
        p.time
          ? clock(p.time)
          : p.left
            ? "退赛"
            : "第 " + (p.laps.length + 1) + " 圈",
      );
      if (p.id === me.id) r.classList.add("mine");
      return r;
    }),
  );
}
