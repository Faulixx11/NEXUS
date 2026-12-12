import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
export function route(
  text: string,
  p: any,
  models: { id: string; efforts: string[] }[],
) {
  const runtime =
    p.runtime === "Auto"
      ? /\b(codex|repo|repository|debug|refactor|quellcode)\b/i.test(text)
        ? "Codex"
        : "GPT"
      : p.runtime;
  if (!["GPT", "Codex"].includes(runtime)) throw Error("Runtime unbekannt");
  const candidates = models.filter(
    (m) => !p.effort || m.efforts.includes(p.effort),
  );
  const complexTask =
    /architektur|beweis|komplex|debug|migration|risiken/i.test(text) ||
    text.length > 1500;
  const target =
    p.mode === "Eco"
      ? "low"
      : complexTask || p.mode === "Maximum"
        ? "high"
        : text.length > 250 || p.mode === "Performance"
          ? "medium"
          : "low";
  const model = p.model
    ? models.find((m) => m.id === p.model)
    : (candidates.find((m) => m.efforts.includes(target)) ?? candidates[0]);
  if (!model || (p.mode === "Manual" && !p.model))
    throw Error("Kontokatalog laden und gültiges Modell wählen");
  const wish = target;
  if (p.effort && !model.efforts.includes(p.effort))
    throw Error("Reasoning nicht unterstützt");
  return {
    runtime,
    model: model.id,
    reason: [
      p.mode,
      p.model ? "Manuelle Modellwahl" : "Kontokatalog",
      complexTask ? "Komplexe Aufgabe" : "Standardaufgabe",
      p.effort
        ? "Manuelle Stufe"
        : model.efforts.includes(target)
          ? "Passende Stufe"
          : "Modellstandard",
    ]
      .filter(Boolean)
      .join(" · "),
    effort:
      p.effort ||
      (p.mode !== "Manual" && model.efforts.includes(wish) ? wish : undefined),
  };
}
export function archive(db: DatabaseSync) {
  const version = Number(db.prepare("PRAGMA user_version").get()?.user_version);
  if (version > 2) throw Error("Datenbank erfordert neuere NEXUS-Version");
  db.exec("PRAGMA foreign_keys=ON; PRAGMA journal_mode=WAL;");
  if (version < 1)
    db.exec(`BEGIN;
 CREATE TABLE IF NOT EXISTS chats(id TEXT PRIMARY KEY,title TEXT,agent TEXT,project TEXT,archived INTEGER DEFAULT 0,updated INTEGER);
 CREATE TABLE IF NOT EXISTS messages(n INTEGER PRIMARY KEY,chat TEXT REFERENCES chats ON DELETE CASCADE,role TEXT,content TEXT,source TEXT);
 CREATE TABLE IF NOT EXISTS events(n INTEGER PRIMARY KEY,time INTEGER,action TEXT,detail TEXT);
 CREATE TABLE IF NOT EXISTS config(k TEXT PRIMARY KEY,v TEXT);
 PRAGMA user_version=1; COMMIT;`);
  if (version < 2)
    db.exec(`BEGIN;
 ALTER TABLE messages ADD COLUMN rating INTEGER CHECK(rating IN (-1,1));
 CREATE INDEX IF NOT EXISTS by_chat ON messages(chat,n);
 PRAGMA user_version=2; COMMIT;`);
  const run = (s: string, ...v: any[]) => db.prepare(s).run(...v);
  const log = (action: string, detail = "") =>
    run("INSERT INTO events VALUES(NULL,?,?,?)", Date.now(), action, detail);
  const get = (k: string) =>
    db.prepare("SELECT v FROM config WHERE k=?").get(k)?.v;
  const set = (k: string, v: string) =>
    run("INSERT OR REPLACE INTO config VALUES(?,?)", k, v);
  if (get("pending")) {
    log("Anfrage unterbrochen", String(get("pending")));
    set("pending", "");
  }
  const history = (id: string) =>
    db.prepare("SELECT * FROM messages WHERE chat=? ORDER BY n").all(id);
  const chat = (id: string) =>
    db.prepare("SELECT * FROM chats WHERE id=?").get(id) as any;
  function add(id: string, role: string, text: string, source: string) {
    if (!text.trim()) throw Error("Leere Nachricht");
    run(
      "INSERT INTO messages(chat,role,content,source) VALUES(?,?,?,?)",
      id,
      role,
      text,
      source,
    );
    run("UPDATE chats SET updated=? WHERE id=?", Date.now(), id);
  }
  function change(a: string, p: any) {
    const id = p.id;
    if (a === "new" || a === "branch") {
      const key = randomUUID(),
        old = a === "branch" ? chat(id) : null;
      run(
        "INSERT INTO chats VALUES(?,?,?,?,0,?)",
        key,
        old ? "Kopie · " + old.title : p.title || "Neuer Chat",
        old?.agent ?? p.agent ?? "",
        old?.project ?? p.project ?? "",
        Date.now(),
      );
      if (old)
        run(
          "INSERT INTO messages(chat,role,content,source) SELECT ?,role,content,source FROM messages WHERE chat=? ORDER BY n",
          key,
          id,
        );
      return key;
    }
    if (!chat(id)) throw Error("Chat fehlt");
    if (a === "rate" && [-1, 1].includes(p.rating)) {
      const changed = run(
        "UPDATE messages SET rating=? WHERE chat=? AND n=? AND role='assistant'",
        p.rating,
        id,
        p.n,
      );
      if (!changed.changes) throw Error("Antwort fehlt");
      log("Feedback", p.rating === 1 ? "Hilfreich" : "Fehlerhaft");
    } else if (a === "delete") run("DELETE FROM chats WHERE id=?", id);
    else if (a === "archive")
      run("UPDATE chats SET archived=1-archived WHERE id=?", id);
    else if (a === "edit")
      run(
        "UPDATE chats SET title=?,agent=?,project=? WHERE id=?",
        p.title,
        p.agent,
        p.project,
        id,
      );
    else if (a === "import")
      add(
        id,
        p.note ? "user" : "assistant",
        p.text,
        p.note ? "Auftrag zur Übergabe" : "Manuell " + (p.ref || ""),
      );
    else throw Error("Aktion unbekannt");
  }
  return {
    get,
    set,
    log,
    chat,
    add,
    history,
    change,
    state: () => ({
      chats: db
        .prepare("SELECT * FROM chats ORDER BY updated DESC")
        .all()
        .map((c) => ({ ...c, messages: history(String(c.id)) })),
      events: db
        .prepare("SELECT * FROM events ORDER BY n DESC LIMIT 100")
        .all(),
      limit: get("limit"),
      mode: get("mode") || "Balanced",
    }),
  };
}
