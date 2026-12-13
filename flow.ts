import type { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
export function flow(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS flows(id TEXT PRIMARY KEY, title TEXT NOT NULL,due INTEGER NOT NULL,period INTEGER NOT NULL,enabled INTEGER NOT NULL,last INTEGER,report TEXT);
CREATE TABLE IF NOT EXISTS flow_results(id TEXT REFERENCES flows ON DELETE CASCADE,due INTEGER,at INTEGER,report TEXT,PRIMARY KEY(id,due))`);
  function act(p: any) {
    if (p.action === "stop") {
      db.exec("UPDATE flows SET enabled=0");
      return;
    }
    if (
      p.action === "pause" ||
      p.action === "resume" ||
      p.action === "delete"
    ) {
      db.prepare(
        p.action === "delete"
          ? "DELETE FROM flows WHERE id=?"
          : "UPDATE flows SET enabled=" +
              (p.action === "pause" ? 0 : 1) +
              " WHERE id=?",
      ).run(p.id);
      return;
    }
    if (
      p.action !== "add" ||
      typeof p.title !== "string" ||
      !p.title.trim() ||
      p.title.length > 80 ||
      !Number.isSafeInteger(p.due) ||
      p.due <= 0 ||
      ![0, 86400000, 604800000].includes(p.period)
    )
      throw Error("Zeitplan ungültig");
    db.prepare(
      "INSERT INTO flows(id,title,due,period,enabled) VALUES(?,?,?,?,1)",
    ).run(randomUUID(), p.title, p.due, p.period);
  }
  function tick(now: number) {
    const pending = db
      .prepare(
        "SELECT * FROM flows WHERE enabled=1 AND due<=? ORDER BY due LIMIT 1",
      )
      .get(now);
    if (!pending) return;
    db.exec("SAVEPOINT flow_tick");
    try {
      const { id, due, period } = pending;
      const counts = db
        .prepare(
          "SELECT count(*) chats, (SELECT count(*) FROM messages WHERE rating=-1) errors, (SELECT count(*) FROM messages WHERE role='assistant' AND rating IS NULL) missing FROM chats",
        )
        .get()!;
      const report =
        counts.chats +
        " Chats · " +
        counts.errors +
        " negativ bewertete Nachrichten · " +
        counts.missing +
        " unbewertete Antworten";
      const written = db
        .prepare("INSERT OR IGNORE INTO flow_results VALUES(?,?,?,?)")
        .run(id, due, now, report);
      if (written.changes)
        db.prepare("INSERT INTO events VALUES(NULL,?,?,?)").run(
          now,
          "Flow · Qualitätsbericht",
          report,
        );
      const t = Number(period),
        next = t
          ? Number(due) + (Math.floor((now - Number(due)) / t) + 1) * t
          : Number(due);
      db.prepare(
        "UPDATE flows SET due=?,enabled=?,last=?,report=? WHERE id=?",
      ).run(next, t ? 1 : 0, now, report, id);
      db.exec("RELEASE flow_tick");
    } catch (e) {
      db.exec("ROLLBACK TO flow_tick; RELEASE flow_tick");
      throw e;
    }
  }
  return {
    act,
    tick,
    list: () => db.prepare("SELECT * FROM flows ORDER BY due").all(),
  };
}
