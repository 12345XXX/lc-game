// Buttons share the keyboard input queue. One finger may slide between arrows
// while the other stays captured on drift.
export function bindTouch(
  pad: HTMLElement,
  before: () => void,
  changed: () => void,
) {
  const fingers = new Map<number, string>();
  const held = new Set<string>();
  function paint() {
    held.clear();
    for (const code of fingers.values()) held.add(code);
    for (const button of pad.querySelectorAll<HTMLButtonElement>("button"))
      button.classList.toggle("pressed", held.has(button.dataset.key));
  }
  function change(id: number, code?: string) {
    if (fingers.get(id) === code) return;
    before();
    if (code === undefined) fingers.delete(id);
    else fingers.set(id, code);
    paint();
    changed();
  }
  pad.oncontextmenu = (e) => e.preventDefault();
  pad.onpointerdown = (e) => {
    const button = (e.target as HTMLElement).closest("button");
    if (!button || e.button !== 0) return;
    e.preventDefault();
    pad.setPointerCapture(e.pointerId);
    change(e.pointerId, button.dataset.key);
  };
  pad.onpointermove = (e) => {
    const old = fingers.get(e.pointerId);
    if (old !== "ArrowRight" && old !== "ArrowLeft") return;
    const next = (
      document.elementFromPoint(e.clientX, e.clientY) as HTMLElement
    )?.dataset.key;
    if (next === "ArrowLeft" || next === "ArrowRight")
      change(e.pointerId, next);
  };
  pad.onpointerup =
    pad.onpointercancel =
    pad.onlostpointercapture =
      (e) => change(e.pointerId);
  return {
    held,
    clear() {
      fingers.clear();
      paint();
    },
  };
}
