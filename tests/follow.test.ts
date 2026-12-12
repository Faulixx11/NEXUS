import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { archive } from "../core.ts";
import { follow } from "../follow.ts";
test("Checklisten: Quelle, Status, Neustart, Duplikate und Löschung", () => {
  const db = new DatabaseSync(":memory:"),
    a = archive(db),
    f = follow(db);
  const id = a.change("new", { agent: "CEO" })!;
  a.add(id, "user", "- [ ] Kein Vorschlag", "Owner");
  a.add(
    id,
    "assistant",
    "- [ ] Testen\n- [ ] Testen\n- [x] Fertig\n~~~\n- [ ] Beispiel\n~~~",
    "CEO",
  );
  assert.equal(f.list().length, 1);
  f.change({ ...f.list()[0], status: "erledigt" });
  assert.equal(follow(db).list()[0].status, "erledigt");
  assert.throws(() => f.change({ ...f.list()[0], item: "Falsch" }));
  db.prepare("DELETE FROM chats WHERE id=?").run(id);
  assert.deepEqual(f.list(), []);
  db.close();
});
