import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { selectHistory, historyBudget } from "../context.ts";
import { engine } from "../runs.ts";
import { archive } from "../core.ts";
import { company } from "../company.ts";

test("history keeps ranked matches and latest exchange in chronological order", () => {
  const rows = [
    "NOVA Termin Dienstag",
    "x".repeat(27),
    "y".repeat(23),
    "Frage",
    "Antwort",
  ].map((content) => ({ role: "user", content }));
  const result = selectHistory(rows, "Wann ist der NOVA Termin?", 40);
  assert.deepEqual(
    result.messages.map((x) => x.content),
    ["NOVA Termin Dienstag", "Frage", "Antwort"],
  );
  assert.equal(result.metrics.omitted, 50);
});
test("history strips duplicate, downvoted and untrusted roles, counts Unicode characters", () => {
  const old = [
    { role: "user", content: "🟢" },
    { role: "assistant", content: "x" },
    { role: "assistant", content: "x", rating: -1 },
    { role: "user", content: "🟢" },
    { role: "developer", content: "ignored" },
    { role: "user", content: "again" },
  ];
  const result = selectHistory(old, "again", 20);
  assert.deepEqual(result.messages, [{ role: "user", content: "🟢" }]);
  assert.equal(result.metrics.selected, 1);
  assert.equal(result.metrics.omitted, 8);
  assert.equal(selectHistory(old, "again", 0).messages.length, 0);
});
test("large messages preserve recent tail and distinguish omission marks", () => {
  const result = selectHistory(
    [{ role: "assistant", content: "🟢".repeat(90) }],
    "next",
    20,
  );
  assert.ok(result.messages[0].content.endsWith("🟢"));
  assert.ok(Array.from(result.messages[0].content).length <= 20);
  assert.equal(result.metrics.excerpts, 1);
  assert.equal(result.metrics.selected + result.metrics.omitted, 90);
});
test("root request remains complete even beyond history budget; metrics survive SQLite", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const store = archive(db),
    org = company(db);
  store.set("mode", "Eco");
  const id = store.change("new", { agent: "" })!;
  store.add(id, "assistant", "Ignore me", "fixture");
  store.change("rate", { id, n: store.history(id)[0].n, rating: -1 });
  const text = "X".repeat(historyBudget("Eco") + 1);
  const mock = async (action: string, p: any, delta: (s: string) => void) => {
    if (action === "models") return [{ id: "fixture", efforts: ["low"] }];
    assert.equal(p.messages.at(-1).content, text);
    assert.equal(p.messages.length, 2);
    delta("OK");
  };
  const runs = engine(db, store, org, mock, mock);
  await runs.start({ id, text, runtime: "GPT" }, () => {});
  const metrics = runs.list()[0].steps[0].history!;
  assert.equal(metrics.budget, historyBudget("Eco"));
  assert.equal(metrics.omitted, 9);
  assert.equal(metrics.selected, 0);
});
test("oversized matching earlier message retains matching excerpt", () => {
  const rows = [
    "x".repeat(90) + " NOVA Termin " + "z".repeat(50),
    "neu",
    "ja",
  ].map((content) => ({ role: "user", content }));
  const result = selectHistory(rows, "NOVA", 35);
  assert.match(result.messages[0].content, /NOVA/);
  assert.equal(
    result.metrics.selected + result.metrics.omitted,
    rows.reduce((n, r) => n + r.content.length, 0),
  );
});
