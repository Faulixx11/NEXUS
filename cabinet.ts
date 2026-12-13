import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

function name(value: unknown) {
  if (
    typeof value !== "string" ||
    !value.trim() ||
    value.length > 80 ||
    /[\x00-\x1f/\\]/.test(value)
  )
    throw Error("Name mit 1–80 Zeichen ohne Schrägstriche angeben");
  return value.trim().normalize("NFC");
}
type Folder = {
  id: string;
  name: string;
  parent: string | null;
  project: string;
  agent: string;
};
export function cabinet(db: DatabaseSync) {
  db.exec(`PRAGMA foreign_keys=ON;
    CREATE TABLE IF NOT EXISTS cabinet_folders(
      id TEXT PRIMARY KEY, name TEXT NOT NULL, parent TEXT REFERENCES cabinet_folders(id) ON DELETE RESTRICT,
      project TEXT NOT NULL DEFAULT '',agent TEXT NOT NULL DEFAULT '');
    CREATE UNIQUE INDEX IF NOT EXISTS cabinet_name ON cabinet_folders(coalesce(parent,''),name COLLATE NOCASE);
    CREATE UNIQUE INDEX IF NOT EXISTS cabinet_rule ON cabinet_folders(project,agent) WHERE project!='' OR agent!='';
    CREATE TABLE IF NOT EXISTS cabinet_override(
      chat TEXT PRIMARY KEY REFERENCES chats(id) ON DELETE CASCADE,
      folder TEXT NOT NULL REFERENCES cabinet_folders(id) ON DELETE RESTRICT);
    CREATE TABLE IF NOT EXISTS cabinet_tags(
      chat TEXT REFERENCES chats(id) ON DELETE CASCADE,
      tag TEXT NOT NULL COLLATE NOCASE,PRIMARY KEY(chat,tag));`);
  function folders() {
    return db
      .prepare("SELECT * FROM cabinet_folders ORDER BY name COLLATE NOCASE")
      .all() as Folder[];
  }
  function state() {
    const tree = folders();
    const rules = new Map(
      tree
        .filter((f) => f.project || f.agent)
        .map((f) => [JSON.stringify([f.project, f.agent]), f.id]),
    );
    const tags = new Map<string, string[]>();
    for (const { chat, tag } of db
      .prepare("SELECT * FROM cabinet_tags ORDER BY tag")
      .all() as { chat: string; tag: string }[]) {
      if (!tags.has(chat)) tags.set(chat, []);
      tags.get(chat)!.push(tag);
    }
    const rows = db
      .prepare(
        "SELECT c.id,c.project,c.agent,o.folder FROM chats c LEFT JOIN cabinet_override o ON o.chat=c.id",
      )
      .all();
    const entries = rows.map(({ id, project, agent, folder }) => {
      const match = (p: unknown, a: unknown) =>
        rules.get(JSON.stringify([p, a]));
      return {
        id: String(id),
        tags: tags.get(String(id)) ?? [],
        manual: !!folder,
        folder: folder
          ? String(folder)
          : (match(project, agent) ??
            match(project, "") ??
            match("", agent) ??
            ""),
        automatic: [project, agent].filter(Boolean).join(" / ") || "Eingang",
      };
    });
    return { folders: tree, entries };
  }
  function act(p: any) {
    const tree = folders();
    const lookup = (id: string) => {
      const f = tree.find((item) => item.id === id);
      if (!f) throw Error("Ordner fehlt");
      return f;
    };
    if (p.action === "folder") {
      const id = p.id ? lookup(p.id).id : randomUUID();
      const parent = p.parent ? lookup(p.parent).id : null;
      let ancestor = parent;
      while (ancestor) {
        if (ancestor === id) throw Error("Zirkuläre Ordnerstruktur");
        ancestor = lookup(ancestor).parent;
      }
      const project = p.project ?? "",
        agent = p.agent ?? "";
      if (
        typeof project !== "string" ||
        typeof agent !== "string" ||
        project.length > 90 ||
        agent.length > 90
      )
        throw Error("Ungültige Regel");
      const title = name(p.name);
      if (
        tree.some(
          (f) =>
            f.id !== id &&
            f.parent === parent &&
            f.name.toLowerCase() === title.toLowerCase(),
        )
      )
        throw Error("Ordnername bereits vergeben");
      if (
        (project || agent) &&
        tree.some(
          (f) => f.id !== id && f.project === project && f.agent === agent,
        )
      )
        throw Error("Diese Regel gehört bereits einem Ordner");
      db.prepare(
        `INSERT INTO cabinet_folders(id,name,parent,project,agent) VALUES(?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET name=excluded.name,parent=excluded.parent,project=excluded.project,agent=excluded.agent`,
      ).run(id, title, parent, project, agent);
      return id;
    }
    if (p.action === "remove") {
      const { id } = lookup(p.id);
      if (
        tree.some((f) => f.parent === id) ||
        db.prepare("SELECT 1 FROM cabinet_override WHERE folder=?").get(id)
      )
        throw Error(
          "Zuerst Unterordner und manuell zugewiesene Chats verschieben",
        );
      db.prepare("DELETE FROM cabinet_folders WHERE id=?").run(id);
      return true;
    }
    if (
      !Array.isArray(p.ids) ||
      !p.ids.length ||
      p.ids.length > 1000 ||
      p.ids.some((id: any) => typeof id !== "string")
    )
      throw Error("1 bis 1.000 Chats auswählen");
    if (!["move", "tag", "untag"].includes(p.action))
      throw Error("Unbekannte Ablageaktion");
    const target =
      p.action === "move"
        ? p.folder === ""
          ? ""
          : lookup(p.folder).id
        : name(p.tag);
    const exists = db.prepare("SELECT 1 FROM chats WHERE id=?");
    const mutate = db.prepare(
      p.action === "tag"
        ? "INSERT OR IGNORE INTO cabinet_tags VALUES(?,?)"
        : p.action === "untag"
          ? "DELETE FROM cabinet_tags WHERE chat=? AND tag=?"
          : target
            ? "INSERT INTO cabinet_override VALUES(?,?) ON CONFLICT(chat) DO UPDATE SET folder=excluded.folder"
            : "DELETE FROM cabinet_override WHERE chat=?",
    );
    db.exec("SAVEPOINT filing");
    try {
      for (const id of new Set<string>(p.ids)) {
        if (!exists.get(id)) throw Error("Chat fehlt");
        mutate.run(id, ...(target ? [target] : []));
      }
      db.exec("RELEASE filing");
      return true;
    } catch (e) {
      db.exec("ROLLBACK TO filing; RELEASE filing");
      throw e;
    }
  }
  return { state, act };
}
