import { randomUUID, createHash } from "node:crypto";
import { Worker, workerData, parentPort } from "node:worker_threads";
import type { DatabaseSync } from "node:sqlite";

const actions = {
  running: ["pause", "cancel"],
  paused: ["resume", "cancel"],
  review: ["approve", "reject", "cancel"],
  completed: [],
  rejected: [],
  cancelled: [],
  failed: [],
};
type State = keyof typeof actions;
type Task = {
  id: string;
  title: string;
  agent: string;
  deps: string[];
  status: "waiting" | "running" | "completed" | "failed";
  result: string;
  durationMs?: number;
};
type RecordData = {
  id: string;
  text: string;
  project: string;
  status: State;
  created: number;
  report: string;
  tasks: Task[];
  sha256: string;
  events: { at: number; action: string; actor: string }[];
};
export type Mission = RecordData & { actions: string[] };

export function checkDag(nodes: Pick<Task, "id" | "deps">[]) {
  const remain = new Map(nodes.map((t) => [t.id, t.deps]));
  if (remain.size !== nodes.length) throw Error("Doppelte Aufgaben-ID");
  const done = new Set<string>();
  while (remain.size) {
    const next = [...remain].find(([, deps]) =>
      deps.every((id) => done.has(id)),
    );
    if (!next) throw Error("Abhängigkeit fehlt oder ist zyklisch");
    done.add(next[0]);
    remain.delete(next[0]);
  }
}

function workflow(): Task[] {
  const task = (
    id: string,
    title: string,
    agent: string,
    deps: string[] = [],
  ): Task => ({ id, title, agent, deps, result: "", status: "waiting" });
  const nodes = [
    task("stats", "Textumfang messen", "Data Analyst"),
    task(
      "requirements",
      "Anforderungen und Fragen erkennen",
      "Requirements Auditor",
    ),
    task("report", "Textprüfung zusammenführen", "CEO", [
      "stats",
      "requirements",
    ]),
    task("quality", "Belege und Vollständigkeit prüfen", "CQO", ["report"]),
  ];
  checkDag(nodes);
  return nodes;
}

const linesOf = (text: string) => text.split(/\r\n?|\n/);
const hash = (text: string) => createHash("sha256").update(text).digest("hex");

function analyze(id: string, text: string) {
  const lines = linesOf(text);
  if (id === "stats") {
    const words = text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0;
    return [
      words +
        (words === 1 ? " Wort · " : " Wörter · ") +
        lines.length +
        (lines.length === 1 ? " Zeile · " : " Zeilen · ") +
        [...text].length +
        " Zeichen",
      "Geschätzte Lesezeit bei 200 Wörtern/min: " +
        Math.ceil(words / 200) +
        " min",
    ].join("\n");
  }
  if (id !== "requirements") throw Error("Unbekannte Aufgabe");
  const requirements: string[] = [],
    questions: string[] = [];
  let count = 0,
    open = 0;
  lines.forEach((line, i) => {
    const value = line.trim();
    const quote =
      "Z. " +
      (i + 1) +
      " · " +
      value.slice(0, 200) +
      (value.length > 200 ? "…" : "");
    if (
      /^(?:[-*•]|\d+[.)]|REQ-\d+|\[[ x]\])|\b(?:muss|müssen|soll|sollen|darf|dürfen|must|shall|should)\b/iu.test(
        value,
      )
    ) {
      if (++count <= 12) requirements.push(quote);
    }
    if (value.includes("?") && ++open <= 12) questions.push(quote);
  });
  return [
    "Mögliche Anforderungen: " + count,
    ...requirements,
    "Fragezeilen: " + open,
    ...questions,
    "Erkennung über Listen, Schlüsselwörter und Fragezeichen. Jeweils bis zu 12 Treffer.",
  ].join("\n");
}

if (parentPort && workerData?.job === "nexus-text-audit") {
  parentPort.postMessage(analyze(workerData.id, workerData.text));
}

export function verifyReport(
  m: Pick<RecordData, "text" | "sha256" | "report" | "tasks">,
) {
  const lines = linesOf(m.text);
  const output = (id: string) =>
    m.tasks.find((t) => t.id === id && t.status === "completed")?.result;
  const stats = output("stats"),
    req = output("requirements");
  if (
    !stats ||
    !req ||
    hash(m.text) !== m.sha256 ||
    !stats.includes(
      lines.length + (lines.length === 1 ? " Zeile · " : " Zeilen · "),
    ) ||
    !m.report.includes(stats + "\n\n" + req) ||
    m.report !== output("report")
  )
    return false;
  return req.split("\n").every((row) => {
    if (!row.startsWith("Z. ")) return true;
    const match = /^Z\. (\d+) · (.+)$/u.exec(row);
    if (!match) return false;
    const line = lines[Number(match[1]) - 1]?.trim();
    return (
      line !== undefined &&
      match[2] === line.slice(0, 200) + (line.length > 200 ? "…" : "")
    );
  });
}

// A single server owns this queue. Only the main thread has access to SQLite.
// The graph and worker functions are fixed. Text never selects code or a file path.
export function scheduler(db: DatabaseSync) {
  db.exec(`CREATE TABLE IF NOT EXISTS mission_audits(
    id TEXT PRIMARY KEY, created INTEGER NOT NULL,
    data TEXT NOT NULL CHECK(json_valid(data))
  ) STRICT`);
  const all = db.prepare(
    "SELECT data FROM mission_audits ORDER BY created DESC,rowid DESC",
  );
  const get = db.prepare("SELECT data FROM mission_audits WHERE id=?");
  const save = db.prepare(
    "INSERT INTO mission_audits VALUES(?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data",
  );
  const parse = (row: any): RecordData => JSON.parse(row.data);
  const read = (id: string) => parse(get.get(id));
  const pending = new Set<string>();
  const pool = new Map<string, Worker>();
  function persist(m: RecordData, action: string, actor = "System") {
    m.events.push({ at: Date.now(), action, actor });
    save.run(m.id, m.created, JSON.stringify(m));
    if (m.status === "running") pending.add(m.id);
    else pending.delete(m.id);
  }
  function stop(m: RecordData) {
    for (const t of m.tasks)
      if (t.status === "running") {
        t.status = "waiting";
        const key = m.id + "/" + t.id;
        const worker = pool.get(key);
        pool.delete(key);
        void worker?.terminate();
      }
  }
  for (const m of all.all().map(parse))
    if (m.status === "running") {
      stop(m);
      m.status = "paused";
      persist(m, "Neustart · Fortsetzung erfordert Freigabe");
    }

  function fail(m: RecordData, t: Task) {
    t.status = "failed";
    t.result = "Prüfung fehlgeschlagen";
    stop(m);
    m.status = "failed";
    persist(m, t.id + " failed", t.agent);
  }

  function launch(m: RecordData, t: Task) {
    const start = performance.now();
    const key = m.id + "/" + t.id;
    t.status = "running";
    persist(m, t.id + " started", t.agent);
    let w: Worker;
    try {
      w = new Worker(new URL(import.meta.url), {
        workerData: { job: "nexus-text-audit", id: t.id, text: m.text },
        env: {},
      });
    } catch {
      fail(m, t);
      return;
    }
    pool.set(key, w);
    const timeout = setTimeout(() => finish(null), 30000);
    function finish(result: unknown) {
      clearTimeout(timeout);
      if (pool.get(key) !== w) return;
      pool.delete(key);
      void w.terminate();
      const current = read(m.id);
      const task = current.tasks.find((x) => x.id === t.id)!;
      task.durationMs = Math.round(performance.now() - start);
      if (typeof result !== "string" || !result.trim()) fail(current, task);
      else {
        task.status = "completed";
        task.result = result;
        persist(current, task.id + " completed", task.agent);
      }
      pump();
    }
    w.once("message", finish);
    w.once("error", () => finish(null));
    w.once("exit", () => finish(null));
  }

  function pump() {
    for (const id of pending) {
      const m = read(id);
      for (const t of m.tasks) {
        if (m.status !== "running") break;
        if (
          t.status !== "waiting" ||
          t.deps.some(
            (dep) =>
              !m.tasks.some((x) => x.id === dep && x.status === "completed"),
          )
        )
          continue;
        if (!t.deps.length) {
          if (pool.size < 2) launch(m, t);
          continue;
        }
        if (t.id === "report") {
          t.result = m.report = [
            "Lokale Textprüfung · " + m.project,
            ...m.tasks
              .filter((x) => t.deps.includes(x.id))
              .map((x) => x.result),
            "Die Prüfung analysiert den Auftragstext. Die darin beschriebenen Arbeiten wurden nicht ausgeführt.",
          ].join("\n\n");
        } else {
          if (!verifyReport(m)) {
            fail(m, t);
            break;
          }
          t.result =
            "Eingabehash, Zeilenbelege und Übernahme beider Ergebnisse geprüft. Inhaltliche Freigabe durch Owner erforderlich.";
          m.status = "review";
        }
        t.status = "completed";
        persist(m, t.id + " completed", t.agent);
      }
    }
  }

  return {
    list(): Mission[] {
      return all
        .all()
        .map(parse)
        .map((m) => ({ ...m, actions: [...actions[m.status]] }));
    },
    create(text: string, project: string) {
      if (
        typeof text !== "string" ||
        !text.trim() ||
        text.length > 100000 ||
        typeof project !== "string" ||
        project.length > 256
      )
        throw Error(
          "Text (1–100.000 Zeichen) und Projekt (max. 256 Zeichen) prüfen",
        );
      const m: RecordData = {
        id: randomUUID(),
        text,
        project,
        status: "running",
        created: Date.now(),
        report: "",
        tasks: workflow(),
        sha256: hash(text),
        events: [],
      };
      persist(m, "created", "Owner");
      pump();
    },
    act(id: string, action: string) {
      const row = get.get(id);
      if (!row) throw Error("Mission fehlt");
      const m = parse(row);
      if (!(actions[m.status] as string[]).includes(action))
        throw Error("Aktion in diesem Zustand gesperrt");
      if (action === "approve" && !verifyReport(m))
        throw Error("Ungültiger Bericht");
      stop(m);
      const states: Record<string, State> = {
        pause: "paused",
        resume: "running",
        cancel: "cancelled",
        approve: "completed",
        reject: "rejected",
      };
      m.status = states[action];
      persist(m, action, "Owner");
      pump();
    },
  };
}
