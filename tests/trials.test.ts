import { test } from "node:test";
import assert from "node:assert/strict";
import { pairedResult } from "../trials.ts";
test("Exakter gepaarter Test ignoriert unvollständige Paare und Gleichstände im Testwert", () => {
  const a = { model: "A", pass: true },
    b = { model: "B", pass: false };
  const [g] = pairedResult([
    ...Array(6).fill({ a, b }),
    { a, b: { ...b, pass: true } },
    { a, b: { ...b, pass: null } },
  ]);
  assert.equal(g.n, 7);
  assert.equal(g.both, 1);
  assert.equal(g.p, 0.03125);
});
