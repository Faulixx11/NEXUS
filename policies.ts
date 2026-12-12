import type { DatabaseSync } from "node:sqlite";
import type { archive } from "./core.ts";
export function policies(db: DatabaseSync, store: ReturnType<typeof archive>) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS policy_versions(id INTEGER PRIMARY KEY, created INTEGER, reason TEXT, snapshot TEXT)",
  );
  const snapshot = () =>
    JSON.stringify({
      rules: store.get("rules") || "{}",
      adaptive: store.get("adaptive") || "no",
      auditTeam: store.get("auditTeam") || "no",
    });
  const record = (reason: string) =>
    db
      .prepare("INSERT INTO policy_versions VALUES(NULL,?,?,?)")
      .run(Date.now(), reason, snapshot());
  if (!db.prepare("SELECT 1 FROM policy_versions LIMIT 1").get())
    record("Ausgangsstand");
  function update(reason: string, apply: () => void) {
    db.exec("SAVEPOINT rules_change");
    try {
      const before = snapshot();
      apply();
      if (before !== snapshot()) {
        record(reason);
        store.log("Regel geändert", reason);
      }
      db.exec("RELEASE rules_change");
    } catch (e) {
      db.exec("ROLLBACK TO rules_change;RELEASE rules_change");
      throw e;
    }
  }
  return {
    update,
    list: () =>
      db
        .prepare(
          "SELECT id,created,reason FROM policy_versions ORDER BY id DESC LIMIT 50",
        )
        .all(),
    restore(id: number) {
      const row = db
        .prepare("SELECT snapshot FROM policy_versions WHERE id=?")
        .get(id);
      if (!row) throw Error("Regelversion fehlt");
      const values = JSON.parse(String(row.snapshot));
      update("Rückkehr zu Version " + id, () => {
        for (const key of ["rules", "adaptive", "auditTeam"])
          store.set(key, values[key]);
      });
    },
  };
}
