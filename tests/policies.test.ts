import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { archive } from "../core.ts";
import { policies } from "../policies.ts";
test("Regelversionen: atomar ändern, zurücknehmen und erneut anwenden", () => {
  const db = new DatabaseSync(":memory:"),
    store = archive(db),
    p = policies(db, store);
  p.update("Feedback", () => store.set("adaptive", "yes"));
  assert.throws(() =>
    p.update("Fehler", () => {
      store.set("adaptive", "no");
      throw Error();
    }),
  );
  assert.equal(store.get("adaptive"), "yes");
  p.restore(1);
  assert.equal(store.get("adaptive"), "no");
  p.restore(2);
  assert.equal(store.get("adaptive"), "yes");
  assert.equal(p.list().length, 4);
  db.close();
});
