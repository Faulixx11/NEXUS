import { DatabaseSync } from "node:sqlite";
import test from "node:test";
import assert from "node:assert/strict";
import { archive } from "../core.ts";
import { cabinet } from "../cabinet.ts";

test("Ablage priorisiert Regeln, behält manuelle Zuordnungen und schreibt nicht bei Abfragen", () => {
  const db = new DatabaseSync(":memory:");
  const store = archive(db);
  const chat = { agent: "CEO", project: "NOVA" };
  const id = store.change("new", chat)!;
  const { act, state } = cabinet(db);
  assert.equal(state().entries[0]?.automatic, "NOVA / CEO");
  const agent = act({ action: "folder", name: "Team", agent: "CEO" });
  assert.equal(state().entries[0]?.folder, agent);
  const project = act({ action: "folder", name: "Produkt", project: "NOVA" });
  assert.equal(state().entries[0]?.folder, project);
  const combined = act({
    action: "folder",
    name: "Leitung",
    parent: project,
    ...chat,
  });
  const other = store.change("new", chat)!;
  assert.ok(state().entries.every((e) => e.folder === combined));
  assert.throws(() =>
    act({ action: "folder", name: "Zyklus", id: project, parent: combined }),
  );
  assert.throws(() => act({ action: "folder", name: "Kopie", ...chat }));
  const ids = [id, other];
  act({ action: "move", ids, folder: agent });
  store.change("edit", { id, title: "Test", agent: "CTO", project: "NOVA" });
  assert.ok(
    cabinet(db)
      .state()
      .entries.every((e) => e.folder === agent && e.manual),
  );
  assert.throws(() => act({ action: "remove", id: agent }));
  act({ action: "move", ids, folder: "" });
  assert.equal(state().entries.find((e) => e.id === id)?.folder, project);
  act({ action: "remove", id: agent });
  const changes = db.prepare("SELECT total_changes() AS n");
  const before = changes.get();
  state();
  state();
  assert.deepEqual(changes.get(), before);
  db.close();
});

test("Bulk-Aktionen sind atomar, Tags verschwinden mit dem Chat", () => {
  const db = new DatabaseSync(":memory:");
  const store = archive(db);
  const id = store.change("new", {})!;
  const { act, state } = cabinet(db);
  const tag = { action: "tag", ids: [id], tag: "Lesen" };
  assert.throws(() => act({ ...tag, ids: [id, "missing"] }));
  assert.deepEqual(state().entries[0]?.tags, []);
  act(tag);
  act({ ...tag, tag: "lesen" });
  assert.deepEqual(state().entries[0]?.tags, ["Lesen"]);
  act({ ...tag, action: "untag" });
  assert.deepEqual(state().entries[0]?.tags, []);
  act(tag);
  store.change("delete", { id });
  assert.equal(db.prepare("SELECT * FROM cabinet_tags").get(), undefined);
  db.close();
});
