import test from "node:test";
import assert from "node:assert/strict";
import { imageRequest, imageResult } from "../localImage.ts";
test("Local image consent, bounded parameters and PNG requirement", () => {
  assert.throws(() => imageRequest({ text: "sky" }));
  assert.throws(() => imageRequest({ approve: true, text: "<extra>" }));
  const p = JSON.parse(
    imageRequest({
      approve: true,
      text: "sky",
      steps: 900,
      url: "external",
      scripts: ["test"],
    }),
  );
  assert.equal(p.steps, 18);
  assert.equal(p.url, undefined);
  assert.equal(p.scripts, undefined);
  assert.throws(() => imageResult('{"images":["SGVsbG8="]}'));
});
