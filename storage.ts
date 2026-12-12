import { DatabaseSync, backup } from "node:sqlite";
import { randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
  unlinkSync,
  readdirSync,
  statSync,
} from "node:fs";
import { homedir } from "node:os";
import { join, resolve, dirname, basename } from "node:path";
import { createInterface } from "node:readline/promises";
import { spawnSync } from "node:child_process";
import { archive } from "./core.ts";

const app = import.meta.dirname,
  version = JSON.parse(readFileSync(join(app, "package.json"), "utf8")).version;
const root = process.env.NEXUS_DATA_DIR
  ? resolve(process.env.NEXUS_DATA_DIR)
  : process.platform === "win32"
    ? join(
        process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local"),
        "NEXUS",
      )
    : join(
        process.env.XDG_DATA_HOME || join(homedir(), ".local", "share"),
        "nexus",
      );
const lock = join(root, "server.lock"),
  pointer = join(root, "current.json"),
  url = "http://127.0.0.1:4317";
function save(path: string, data: unknown) {
  const temp = path + "." + randomUUID();
  writeFileSync(temp, JSON.stringify(data, null, 2), {
    flag: "wx",
    mode: 0o600,
  });
  renameSync(temp, path);
}
function current() {
  if (!existsSync(pointer)) return join(root, "nexus.sqlite");
  const name = JSON.parse(readFileSync(pointer, "utf8")).name;
  if (
    !/^nexus(-[a-f0-9-]+)?\.sqlite$/.test(name) ||
    !existsSync(join(root, name))
  )
    throw Error("Aktive Datenbank fehlt. Sicherung prüfen.");
  return join(root, name);
}
function running() {
  if (!existsSync(lock)) return;
  const info = JSON.parse(readFileSync(lock, "utf8"));
  if (
    !Number.isSafeInteger(info.pid) ||
    info.pid <= 0 ||
    !/^[a-f0-9-]+$/.test(info.id)
  )
    throw Error("Startschutz prüfen");
  try {
    process.kill(info.pid, 0);
    return info;
  } catch (e: any) {
    if (e.code !== "ESRCH") throw e;
  }
}
function acquire() {
  // SQLite releases this independent lock even when a server crashes.
  const guard = new DatabaseSync(join(root, "instance.sqlite"));
  const id = randomUUID();
  try {
    guard.exec("BEGIN EXCLUSIVE");
  } catch {
    guard.close();
    throw Error("NEXUS läuft bereits. Bitte zuerst beenden.");
  }
  try {
    save(lock, { pid: process.pid, id });
  } catch (e) {
    guard.close();
    throw e;
  }
  const stop = join(root, id + ".stop");
  const timer = setInterval(() => {
    if (existsSync(stop)) {
      unlinkSync(stop);
      if (!process.emit("SIGTERM", "SIGTERM")) process.exit(0);
    }
  }, 400).unref();
  function release() {
    clearInterval(timer);
    process.off("exit", release);
    try {
      if (existsSync(lock)) unlinkSync(lock);
    } finally {
      guard.close();
    }
  }
  process.once("exit", release);
  return release;
}
function validate(db: DatabaseSync) {
  const n = Number(db.prepare("PRAGMA user_version").get()?.user_version);
  if (
    n < 1 ||
    n > 2 ||
    db.prepare("PRAGMA quick_check").get()?.quick_check !== "ok"
  )
    throw Error("Datenbank inkompatibel oder beschädigt. Keine Übernahme.");
  db.prepare(
    "SELECT c.id,m.content FROM chats c JOIN messages m ON m.chat=c.id LIMIT 0",
  ).all();
  return n;
}
export function legacyCandidates(paths: string[]) {
  return [...new Set(paths.map((p) => resolve(p)))].filter(
    (path) => existsSync(path) && statSync(path).isFile(),
  );
}
async function choose() {
  if (process.env.NEXUS_IMPORT) {
    const path = resolve(process.env.NEXUS_IMPORT);
    if (!existsSync(path)) throw Error("NEXUS_IMPORT prüfen");
    return path;
  }
  const parent = dirname(app);
  const paths = legacyCandidates([
    join(app, ".local", "nexus.sqlite"),
    join(process.cwd(), ".local", "nexus.sqlite"),
    ...readdirSync(parent, { withFileTypes: true })
      .filter((d) => d.isDirectory() && /^nexus/i.test(d.name))
      .map((d) => join(parent, d.name, ".local", "nexus.sqlite")),
  ]);
  if (paths.length === 0) return;
  if (paths.length === 1 && paths[0] === join(app, ".local", "nexus.sqlite"))
    return paths[0];
  paths.forEach((p, i) =>
    console.log(i + 1, p, statSync(p).mtime.toISOString()),
  );
  if (!process.stdin.isTTY)
    throw Error(
      "Bitte NEXUS_IMPORT auf den vollständigen Pfad der gewünschten Datenbank setzen.",
    );
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const index = Number(
      await rl.question(
        "Welche Datenbank übernehmen? Nummer oder Enter zum Abbrechen: ",
      ),
    );
    if (!paths[index - 1]) throw Error("Keine Datenbank ausgewählt");
    return paths[index - 1];
  } finally {
    rl.close();
  }
}
export async function snapshot(db: DatabaseSync, backupDir: string) {
  const file = join(
    backupDir,
    "backup-" + Date.now() + "-" + randomUUID() + ".sqlite",
  );
  await backup(db, file);
  const check = new DatabaseSync(file, { readOnly: true });
  try {
    validate(check);
  } finally {
    check.close();
  }
  return file;
}
export async function openStorage(demo: boolean, restore?: string) {
  if (demo)
    return {
      db: new DatabaseSync(":memory:"),
      backupDir: "",
      release: () => {},
    };
  mkdirSync(root, { recursive: true, mode: 0o700 });
  const release = acquire();
  let db: DatabaseSync | undefined;
  try {
    const backupDir = join(root, "backups");
    for (const dir of [
      backupDir,
      join(root, "artifacts"),
      join(root, "attachments"),
    ])
      mkdirSync(dir, { recursive: true, mode: 0o700 });
    const target = current(),
      existing = existsSync(target);
    const source = restore || (existing ? target : await choose());
    const file = restore
      ? join(root, "nexus-" + randomUUID() + ".sqlite")
      : target;
    if (restore && existing) {
      const prior = new DatabaseSync(target, { readOnly: true });
      try {
        await snapshot(prior, backupDir);
      } finally {
        prior.close();
      }
    }
    let previous = 0,
      saved = "";
    if (source) {
      const old = new DatabaseSync(source, { readOnly: true });
      try {
        previous = validate(old);
        saved = await snapshot(old, backupDir);
      } finally {
        old.close();
      }
    }
    if (source && source !== file) {
      const staging = join(root, "migration-" + randomUUID() + ".sqlite");
      const copy = new DatabaseSync(saved, { readOnly: true });
      try {
        await backup(copy, staging);
      } finally {
        copy.close();
      }
      const check = new DatabaseSync(staging);
      try {
        archive(check);
        validate(check);
        check.exec("PRAGMA wal_checkpoint(TRUNCATE)");
      } finally {
        check.close();
      }
      if (existsSync(file)) throw Error("Ziel existiert bereits");
      renameSync(staging, file);
    }
    db = new DatabaseSync(file);
    archive(db);
    const schema = validate(db);
    save(pointer, { name: basename(file) });
    save(join(root, "update.json"), {
      version,
      previous,
      schema,
      saved: basename(saved),
      time: new Date().toISOString(),
      mode: restore
        ? "restore"
        : existing
          ? "start"
          : source
            ? "migration"
            : "new",
    });
    return { db, backupDir, release };
  } catch (e) {
    db?.close();
    release();
    throw e;
  }
}
async function health() {
  try {
    const response = await fetch(url + "/health", {
      signal: AbortSignal.timeout(2000),
      redirect: "error",
    });
    return (await response.json().catch(() => ({}))).service === "NEXUS"
      ? "NEXUS"
      : "Port belegt";
  } catch (e: any) {
    return e.cause?.code === "ECONNREFUSED" ? "offline" : "Port prüfen";
  }
}
async function diagnose() {
  const server = await health();
  let database = "Keine aktive Datenbank",
    auth = "Nicht eingerichtet";
  try {
    const file = current();
    if (existsSync(file)) {
      const db = new DatabaseSync(file, { readOnly: true });
      try {
        database = "OK · Schema " + validate(db);
      } finally {
        db.close();
      }
    }
  } catch {
    database = "Fehler · Sicherung und Version prüfen";
  }
  try {
    if (
      existsSync(
        join(
          homedir(),
          ".nexus-auth",
          process.platform === "win32" ? "profiles.dpapi" : "profiles.json",
        ),
      )
    ) {
      const { gpt } = await import("./gpt.ts");
      const s = await gpt("status", {}, () => {}, new AbortController().signal);
      auth = s.connected
        ? "Planfreigabe gespeichert, online ungeprüft"
        : s.signedIn
          ? "Planfreigabe fehlt"
          : "Anmeldung erforderlich";
    }
  } catch {
    auth = "Kontospeicher prüfen";
  }
  const codex =
    spawnSync(process.platform === "win32" ? "where.exe" : "which", ["codex"], {
      stdio: "ignore",
      timeout: 3000,
    }).status === 0;
  const report = {
    version,
    node: process.version,
    server,
    database,
    auth,
    catalog: "Online in NEXUS aktualisieren",
    codex: codex ? "Im PATH gefunden" : "Codex CLI fehlt im PATH",
    time: new Date().toISOString(),
  };
  console.log(report);
  mkdirSync(root, { recursive: true, mode: 0o700 });
  save(join(root, "diagnose.json"), report);
}
async function cli() {
  if (process.argv[2] === "diagnose") return diagnose();
  if (process.argv[2] === "stop") {
    const info = running();
    if (!info) throw Error("Kein NEXUS-Server aktiv.");
    writeFileSync(join(root, info.id + ".stop"), "stop", { mode: 0o600 });
    console.log("Beenden angefordert.");
  } else if (process.argv[2] === "restore" && process.argv[3]) {
    const s = await openStorage(false, resolve(process.argv[3]));
    s.db.close();
    s.release();
    console.log("Sicherung als neue Datenbank aktiviert.");
  } else if (process.argv[2] === "check") {
    const h = await health();
    if (h === "NEXUS") {
      process.exitCode = 10;
      return;
    }
    if (h !== "offline" || running())
      throw Error("Port 4317 belegt oder Server startet noch.");
  } else throw Error("Befehl prüfen");
}
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename)
  await cli().catch(() => {
    console.error(
      "Vorgang fehlgeschlagen. Port 4317, laufende Instanz und Datenbank prüfen.",
    );
    process.exitCode = 1;
  });
