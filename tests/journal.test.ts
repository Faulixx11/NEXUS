import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { archive } from "../core.ts";
import { journal } from "../journal.ts";

test("Journal backfill, scoped FTS, update, archive, rollback and cascade", () => {
  const db = new DatabaseSync(":memory:");
  const store = archive(db);
  const id = store.change("new", { project: "NOVA" });
  assert.ok(id);
  store.add(id, "user", "Prüfung der Lernziele", "Owner");
  assert.equal(journal(db, "Pruf", "NOVA").rows[0]?.id, id);
  assert.equal(journal(db, "role:assistant Lern", "").rows.length, 0);
  store.add(id, "assistant", "Lernziele erfüllt", "Reviewer");
  assert.equal(journal(db, "role:assistant Lern", "").rows.length, 1);
  assert.equal(journal(db, "Lern", "\0").rows.length, 0);
  db.exec("UPDATE messages SET content='Ersetzt' WHERE role='user'");
  assert.equal(journal(db, "Pruf", "").rows.length, 0);
  store.change("archive", { id });
  assert.equal(journal(db, "", "NOVA").rows[0]?.archived, 1);
  db.exec("BEGIN");
  store.change("delete", { id });
  assert.equal(journal(db, "Lern", "").rows.length, 0);
  db.exec("ROLLBACK");
  assert.equal(journal(db, "Lern", "").rows.length, 1);
  store.change("delete", { id });
  assert.equal(
    db
      .prepare("SELECT rowid FROM journal_fts WHERE journal_fts MATCH 'Lern*'")
      .get(),
    undefined,
  );
  db.close();
});
