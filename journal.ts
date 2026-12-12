import type { DatabaseSync } from "node:sqlite";

function ensureIndex(db: DatabaseSync) {
  if (db.prepare("SELECT 1 FROM sqlite_schema WHERE name='journal_fts'").get())
    return;
  db.exec("SAVEPOINT journal_init");
  try {
    db.exec(`
      CREATE VIRTUAL TABLE journal_fts USING fts5(content, source, content='messages', content_rowid='n', tokenize='unicode61 remove_diacritics 2');
      CREATE TRIGGER journal_insert AFTER INSERT ON messages BEGIN
        INSERT INTO journal_fts(rowid,content,source) VALUES(new.n,new.content,new.source);
      END;
      CREATE TRIGGER journal_remove AFTER DELETE ON messages BEGIN
        INSERT INTO journal_fts(journal_fts,rowid,content,source) VALUES('delete',old.n,old.content,old.source);
      END;
      CREATE TRIGGER journal_change AFTER UPDATE OF content,source ON messages BEGIN
        INSERT INTO journal_fts(journal_fts,rowid,content,source) VALUES('delete',old.n,old.content,old.source);
        INSERT INTO journal_fts(rowid,content,source) VALUES(new.n,new.content,new.source);
      END;
      INSERT INTO journal_fts(journal_fts) VALUES('rebuild');
      RELEASE journal_init;
    `);
  } catch (e) {
    db.exec("ROLLBACK TO journal_init; RELEASE journal_init");
    throw e;
  }
}

// Local evidence only. Chat contents never become verified knowledge automatically.
export function journal(db: DatabaseSync, query: string, project: string) {
  if (
    typeof project !== "string" ||
    project.length > 100 ||
    typeof query !== "string" ||
    query.length > 300
  )
    throw Error("Journalfilter ungültig");
  ensureIndex(db);
  const role = /^role:(user|assistant)(?:\s|$)/.exec(query)?.[1];
  const text = query.replace(/^role:(user|assistant)(?:\s|$)/, "").trim();
  const tokens = text.match(/[\p{L}\p{N}]+/gu) ?? [];
  if (text && !tokens.length) return { rows: [], truncated: false };
  if (tokens.length > 20) throw Error("Höchstens 20 Suchbegriffe");
  const where: string[] = [],
    params: string[] = [];
  if (text) {
    where.push("journal_fts MATCH ?");
    params.push(tokens.map((t) => '"' + t + '"*').join(" AND "));
  }
  if (role) {
    where.push("m.role=?");
    params.push(role);
  }
  if (project) {
    where.push("c.project=?");
    params.push(project === "\0" ? "" : project);
  }
  const rows = db
    .prepare(
      `SELECT c.id,c.title,c.project,c.agent,c.archived,c.updated,
    m.n,m.role,m.source,${text ? "snippet(journal_fts,0,'›','‹',' … ',32)" : "substr(m.content,1,260)"} AS excerpt
    FROM messages m JOIN chats c ON c.id=m.chat
    ${text ? "JOIN journal_fts ON journal_fts.rowid=m.n" : ""}
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
    ORDER BY ${text ? "rank," : ""} c.updated DESC,m.n DESC LIMIT 101`,
    )
    .all(...params);
  return { rows: rows.slice(0, 100), truncated: rows.length > 100 };
}
