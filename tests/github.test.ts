import { inspect } from "../github.ts";
import assert from "node:assert/strict";
import test from "node:test";
test("GitHub akzeptiert nur öffentliche Referenzen ohne URL-Zusätze und feste Pfade", async (t) => {
  for (const invalid of [
    "https://localhost/a/b",
    "a/..",
    "a/b?key=x",
    "a/b#f",
    "a/b/c",
    "https://github.com.evil/a/b",
  ])
    await assert.rejects(inspect(invalid, "branches"), /Referenz/);
  t.mock.method(globalThis, "fetch", async (url: string) => {
    assert.equal(
      url,
      "https://api.github.com/repos/openai/codex/branches?per_page=10",
    );
    return Response.json([{ name: "main", commit: { sha: "sample" } }]);
  });
  assert.deepEqual(
    await inspect("https://github.com/openai/codex", "branches"),
    ["main · sample"],
  );
});
