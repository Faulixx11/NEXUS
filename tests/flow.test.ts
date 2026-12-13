import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { archive } from "../core.ts";
import { flow } from "../flow.ts";
test("Flow pausiert, übersteht Neustart und bündelt verpasste Termine", () => {
  const db = new DatabaseSync(":memory:");
  archive(db);
  const f = flow(db);
  const p = { action: "add", title: "T", period: 86400000, due: 100 };
  assert.throws(() => f.act({ ...p, period: 1 }));
  f.act(p);
  f.act({ action: "stop" });
  f.tick(101);
  assert.equal(f.list()[0].last, null);
  const g = flow(db);
  g.act({ action: "resume", id: g.list()[0].id });
  g.tick(999999999);
  g.tick(999999999);
  assert.equal(db.prepare("select count(*) n from flow_results").get()?.n, 1);
  assert.ok(Number(g.list()[0].due) > 999999999);
  db.close();
});
test("Bedingte Workflows liefern genau einen Bericht bei Bedarf", () => {
  const db = new DatabaseSync(":memory:"),
    store = archive(db),
    f = flow(db);
  const p = {
    action: "add",
    title: "T",
    period: 86400000,
    due: 100,
    steps: ["quality", "pending", "issues", "inbox"],
  };
  assert.throws(() => f.act({ ...p, steps: ["inbox", "quality"] }));
  assert.throws(() => f.act({ ...p, steps: ["exec"] }));
  f.act(p);
  f.tick(101);
  assert.equal(f.inbox().length, 0);
  const chat = store.change("new", { agent: "CEO" })!;
  store.add(chat, "assistant", "- [ ] Prüfen", "Test");
  f.tick(86400100);
  f.tick(86400100);
  assert.equal(f.inbox().length, 1);
  db.close();
});
