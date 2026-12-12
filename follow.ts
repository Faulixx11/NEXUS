import type { DatabaseSync } from "node:sqlite";
export function follow(db: DatabaseSync) {
  db.exec(
    `CREATE TABLE IF NOT EXISTS followups(message INTEGER REFERENCES messages(n) ON DELETE CASCADE, item TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('offen','erledigt','verworfen')), PRIMARY KEY(message,item))`,
  );
  db.exec(`CREATE TEMP TABLE IF NOT EXISTS follow_revision(n INTEGER);
  INSERT INTO follow_revision SELECT 0 WHERE NOT EXISTS(SELECT 1 FROM follow_revision);
  CREATE TEMP TRIGGER IF NOT EXISTS f_insert AFTER INSERT ON messages BEGIN UPDATE follow_revision SET n=n+1; END;
  CREATE TEMP TRIGGER IF NOT EXISTS f_delete AFTER DELETE ON messages BEGIN UPDATE follow_revision SET n=n+1; END;
  CREATE TEMP TRIGGER IF NOT EXISTS f_edit AFTER UPDATE OF content,role ON messages BEGIN UPDATE follow_revision SET n=n+1; END;
  CREATE TEMP TRIGGER IF NOT EXISTS f_status AFTER INSERT ON followups BEGIN UPDATE follow_revision SET n=n+1; END;`);
  let saved = -1,
    cache: any[] = [];
  function list() {
    const rev = Number(db.prepare("SELECT n FROM follow_revision").get()?.n);
    if (saved === rev) return cache;
    const seen = new Set<string>(),
      rows: any[] = [];
    for (const m of db
      .prepare(
        "SELECT n,chat,content FROM messages WHERE role='assistant' AND content LIKE '%[ ]%' ORDER BY n DESC",
      )
      .iterate()) {
      let code = false;
      for (const line of String(m.content).split("\n")) {
        if (/^\s*(```|~~~)/.test(line)) {
          code = !code;
          continue;
        }
        if (code) continue;
        const item = line.match(/^\s*[-*+] \[ \]\s+(.{2,400})$/)?.[1].trim();
        if (!item) continue;
        const key = JSON.stringify([m.chat, item.toLowerCase()]);
        if (seen.has(key)) continue;
        seen.add(key);
        const status =
          db
            .prepare("SELECT status FROM followups WHERE message=? AND item=?")
            .get(m.n, item)?.status || "offen";
        rows.push({ message: m.n, chat: m.chat, item, status });
      }
    }
    saved = rev;
    cache = rows;
    return rows;
  }
  function change(p: any) {
    if (!list().some((x) => x.message === p.message && x.item === p.item))
      throw Error("Quelle fehlt");
    db.prepare("INSERT OR REPLACE INTO followups VALUES(?,?,?)").run(
      p.message,
      p.item,
      p.status,
    );
  }
  return { list, change };
}
