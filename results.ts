export type Timing = { laps: number[]; time: number };
export function recordCrossing(
  t: Timing,
  distance: number,
  length: number,
  tick: number,
) {
  if (t.time || distance < (t.laps.length + 1) * length) return;
  t.laps.push(tick - t.laps.reduce((sum, lap) => sum + lap, 0));
  if (t.laps.length === 3) t.time = tick;
}

type Racer = Timing & { left?: boolean; id: number; s: { d: number } };
export function standings<T extends Racer>(players: T[]) {
  return players.slice().sort((a, b) => {
    if (a.time || b.time)
      return (a.time || Infinity) - (b.time || Infinity) || a.id - b.id;
    if (!!a.left !== !!b.left) return a.left ? 1 : -1;
    return b.s.d - a.s.d || a.id - b.id;
  });
}

export type Result = Timing & {
  track: string;
  car: number;
  date: number;
  rank: number;
  field: number;
  online: boolean;
};
type Archive = { recent: Result[]; best: Result | null; fastest: number };
const empty = (): Archive => ({ recent: [], best: null, fastest: 0 });
const key = (track: string) => "sun.results.v1." + track;
export function readResults(track: string): Archive {
  try {
    const data = JSON.parse(localStorage.getItem(key(track)) ?? "null");
    if (
      data &&
      Array.isArray(data.recent) &&
      data.recent.every(
        (r) =>
          r?.track === track &&
          Array.isArray(r.laps) &&
          r.laps.length === 3 &&
          r.laps.every(Number.isSafeInteger),
      ) &&
      data.best?.track === track &&
      Number.isSafeInteger(data.fastest)
    )
      return data;
  } catch {}
  return empty();
}

export function saveResult(r: Result) {
  const archive = readResults(r.track);
  const pb = !archive.best || r.time < archive.best.time;
  if (pb) archive.best = r;
  archive.fastest = Math.min(archive.fastest || Infinity, ...r.laps);
  archive.recent = [r, ...archive.recent.slice(0, 29)];
  try {
    localStorage.setItem(key(r.track), JSON.stringify(archive));
    return { archive, pb, saved: true };
  } catch {
    return { archive, pb, saved: false };
  }
}
