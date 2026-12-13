import { follow } from "./follow.ts";
import { validateSteps } from "./workflow.ts";
import type { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
export function flow(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS flows(id TEXT PRIMARY KEY, title TEXT NOT NULL,due INTEGER NOT NULL,period INTEGER NOT NULL,enabled INTEGER NOT NULL,last INTEGER,report TEXT);
CREATE TABLE IF NOT EXISTS flow_results(id TEXT REFERENCES flows ON DELETE CASCADE,due INTEGER,at INTEGER,report TEXT,PRIMARY KEY(id,due))`);
  if (
    !db
      .prepare("PRAGMA table_info(flows)")
      .all()
      .some((x) => x.name === "steps")
  )
    db.exec(
      "ALTER TABLE flows ADD COLUMN steps TEXT NOT NULL DEFAULT '[" +
        '\"quality\"' +
        "]'",
    );
  db.exec(
    "CREATE TABLE IF NOT EXISTS flow_inbox(id INTEGER PRIMARY KEY,flow TEXT REFERENCES flows ON DELETE CASCADE,created INTEGER,report TEXT)",
  );
  function act(p: any) {
    if (p.action === "execute") {
      const row = db
        .prepare("SELECT * FROM flows WHERE id=? AND enabled=1")
        .get(p.id);
      if (!row) throw Error("Plan nicht aktiv");
      if (Number(row.due) > Date.now())
        db.prepare("UPDATE flows SET due=? WHERE id=?").run(Date.now(), p.id);
      tick(Date.now(), String(p.id));
      return;
    }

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
      "INSERT INTO flows(id,title,due,period,enabled,steps) VALUES(?,?,?,?,1,?)",
    ).run(
      randomUUID(),
      p.title,
      p.due,
      p.period,
      JSON.stringify(validateSteps(p.steps ?? ["quality"])),
    );
  }
  function tick(now: number, only = "") {
    const pending = db
      .prepare(
        "SELECT * FROM flows WHERE enabled=1 AND due<=? AND (?='' OR id=?) ORDER BY due LIMIT 1",
      )
      .get(now, only, only);
    if (!pending) return;
    db.exec("SAVEPOINT flow_tick");
    try {
      const { id, due, period } = pending;
      const steps = validateSteps(JSON.parse(String(pending.steps)));
      const lines: string[] = [];
      let issues = 0,
        inbox = false;
      const count = (sql: string) => Number(db.prepare(sql).get()?.n);
      for (const key of steps) {
        if (key === "quality") {
          const negative = count(
            "SELECT count(*) n FROM messages WHERE rating=-1",
          );
          issues += negative;
          lines.push(
            count("SELECT count(*) n FROM chats") +
              " Chats, " +
              negative +
              " negative Bewertungen, " +
              count(
                "SELECT count(*) n FROM messages WHERE role='assistant' AND rating IS NULL",
              ) +
              " unbewertete Antworten",
          );
        }
        if (key === "pending") {
          const n = follow(db)
            .list()
            .filter((x) => x.status === "offen").length;
          issues += n;
          lines.push(n + " offene Punkte");
        }
        if (key === "research")
          lines.push(
            count("SELECT count(*) n FROM research_reports") +
              " Rechercheberichte",
          );
        if (key === "failures") {
          const n = count(
            "SELECT count(*) n FROM executions WHERE json_extract(data,'$.status')='failed'",
          );
          issues += n;
          lines.push(n + " fehlgeschlagene Läufe");
        }
        if (key === "issues" && !issues) {
          lines.push("Keine Probleme in den bisherigen Schritten · gestoppt");
          break;
        }
        if (key === "inbox") inbox = true;
      }
      const report = lines.join(" · ");
      const written = db
        .prepare("INSERT OR IGNORE INTO flow_results VALUES(?,?,?,?)")
        .run(id, due, now, report);
      if (written.changes && inbox)
        db.prepare(
          "INSERT INTO flow_inbox(flow,created,report) VALUES(?,?,?)",
        ).run(id, now, report);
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
    inbox: () =>
      db
        .prepare(
          "SELECT i.*,f.title FROM flow_inbox i JOIN flows f ON f.id=i.flow ORDER BY i.id DESC LIMIT 50",
        )
        .all(),
    list: () => db.prepare("SELECT * FROM flows ORDER BY due").all(),
  };
}
