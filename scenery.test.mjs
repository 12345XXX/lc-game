import test from "node:test";
import assert from "node:assert/strict";
import * as T from "three";
import { tracks } from "./tracks.ts";
import { scenery } from "./scenery.ts";
test("六条新赛道每米抽样，入口锥桶以外的布景边界不进入驾驶区", () => {
  // Node has no canvas. Label pixels have no effect on geometry.
  global.document = {
    createElement: () => ({
      getContext: () => ({
        fillRect() {},
        fillText() {},
        createLinearGradient() {
          return { addColorStop() {} };
        },
      }),
    }),
  };
  for (const t of tracks.slice(1)) {
    const scene = scenery(t);
    const road = [];
    for (let d = 0; d < t.L; d += 1) road.push(t.point(d));
    let problems = [];
    for (const obj of scene.children)
      if (obj.isInstancedMesh) {
        const geom = obj.geometry;
        geom.computeBoundingBox();
        for (let i = 0; i < obj.count; i++) {
          const m = new T.Matrix4();
          obj.getMatrixAt(i, m);
          const box = geom.boundingBox.clone().applyMatrix4(m);
          if (box.min.y > 3 || box.max.y < 0.1) continue;
          const mid = box.getCenter(new T.Vector3());
          const inv = m.clone().invert();
          for (const [d, p] of road.entries()) {
            if (Math.hypot(p.x - mid.x, p.z - mid.z) > 60) continue;
            let hit = false;
            for (const l of [-9.8, -8, -6, -4, -2, 0, 2, 4, 6, 8, 9.8]) {
              const x = p.x - Math.sin(p.angle) * l,
                z = p.z + Math.cos(p.angle) * l;
              const pt = new T.Vector3(x, 1, z);
              if (!box.containsPoint(pt)) continue;
              if (geom.boundingBox.containsPoint(pt.applyMatrix4(inv))) {
                problems.push([
                  d,
                  l,
                  geom.type,
                  obj.material.color.getHexString(),
                  mid.x.toFixed(0),
                  mid.z.toFixed(0),
                ]);
                hit = true;
                break;
              }
            }
            if (hit) break;
          }
        }
      }
    assert.equal(
      problems.length,
      1,
      t.name + JSON.stringify(problems.slice(0, 5)),
    );
    const [d, l, kind] = problems[0];
    assert.equal(kind, "CylinderGeometry");
    assert(Math.abs(d - (t.cut.d - 27)) < 1);
    assert.equal(l, 4);
  }
});
