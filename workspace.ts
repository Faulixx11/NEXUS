import { tmpdir } from "node:os";
import { mkdtempSync, rmSync } from "node:fs";
import { randomUUID, createHash } from "node:crypto";
import { isAbsolute, join, resolve, dirname, relative } from "node:path";
import {
  lstatSync,
  readFileSync,
  realpathSync,
  renameSync,
  writeFileSync,
  unlinkSync,
} from "node:fs";
import { execFileSync } from "node:child_process";

type Change = {
  failedCheck?: boolean;
  file: string;
  before: string;
  after: string;
  approval: string;
};
type Project = {
  root: string;
  files: string[];
  head: string;
  pending?: Change;
  undo?: Change;
  groupPending?: Batch;
  groupUndo?: Batch;
};
const projects = new Map<string, Project>();
const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const env = {
  PATH: process.env.PATH,
  SystemRoot: process.env.SystemRoot,
  GIT_CONFIG_NOSYSTEM: "1",
  GIT_CONFIG_GLOBAL: process.platform === "win32" ? "NUL" : "/dev/null",
  GIT_NO_LAZY_FETCH: "1",
  GIT_TERMINAL_PROMPT: "0",
};
function git(root: string, ...args: string[]) {
  try {
    return execFileSync(
      "git",
      [
        "--no-pager",
        "-c",
        "core.fsmonitor=false",
        "-c",
        "core.hooksPath=",
        ...args,
      ],
      {
        env,
        cwd: root,
        timeout: 3500,
        maxBuffer: 2e6,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "ignore"],
        windowsHide: true,
      },
    );
  } catch {
    throw Error("Git nicht verfügbar oder ungültiges Repository mit HEAD.");
  }
}
function checkRoot(root: string) {
  if (
    !isAbsolute(root) ||
    /^[/\\]{2}/.test(root) ||
    resolve(root) !== realpathSync(root) ||
    !lstatSync(join(root, ".git")).isDirectory()
  )
    throw Error("Lokales Git-Hauptverzeichnis ohne Verknüpfungen wählen.");
  const overlap = (a: string, b: string) => {
    const r = relative(a, b);
    return !isAbsolute(r) && !r.startsWith("..");
  };
  if (overlap(root, process.cwd()) || overlap(process.cwd(), root))
    throw Error("NEXUS und übergeordnete Arbeitsbereiche sind geschützt.");
}
function load(pr: Project, file: string) {
  if (!pr.files.includes(file)) throw Error("Datei nicht freigegeben.");
  checkRoot(pr.root);
  const path = join(pr.root, file);
  if (realpathSync(path) !== path) throw Error("Verknüpfungen gesperrt.");
  const stat = lstatSync(path);
  if (!stat.isFile() || stat.nlink !== 1 || stat.size > 48000)
    throw Error("Nur reguläre Dateien bis 48 KB.");
  const text = new TextDecoder("utf-8", {
    fatal: true,
    ignoreBOM: true,
  }).decode(readFileSync(path));
  validate(text);
  return { text, path, mode: stat.mode & 0o777 };
}
function validate(text: string) {
  if (
    typeof text !== "string" ||
    Buffer.byteLength(text) > 48000 ||
    /[\0\u202a-\u202e\u2066-\u2069]/u.test(text) ||
    Buffer.from(text).toString() !== text
  )
    throw Error("Ungültiger Text oder Größenlimit erreicht.");
}
function syntax(file: string, text: string) {
  try {
    if (file.endsWith(".json")) {
      JSON.parse(text);
      return "JSON gültig";
    }
    if (/\.[cm]?js$/.test(file)) {
      const dir = mkdtempSync(join(tmpdir(), "nexus-check-"));
      try {
        const path = join(
          dir,
          file.endsWith(".cjs") ? "draft.cjs" : "draft.mjs",
        );
        writeFileSync(path, text, { flag: "wx", mode: 0o600 });
        execFileSync(process.execPath, ["--check", path], {
          env,
          timeout: 2500,
          stdio: "ignore",
          windowsHide: true,
        });
      } finally {
        rmSync(dir, { recursive: true, force: true });
      }
      return "JavaScript-Syntax gültig";
    }
    return "Nur UTF-8 und Dateigröße geprüft";
  } catch {
    throw Error("Syntaxprüfung fehlgeschlagen. Entwurf korrigieren.");
  }
}
type Patch = { file: string; before: string; after: string };
type Batch = { approval: string; patches: Patch[] };

function regression(file: string, before: string, after: string) {
  const checks = [syntax(file, after)];
  if (
    (before.trim() && !after.trim()) ||
    /^(<<<<<<<|=======|>>>>>>>)( |$)/m.test(after)
  )
    throw Error(file + " · Leere Datei oder Konfliktmarkierung.");
  checks.push("Keine Konfliktmarker");
  if (file.endsWith(".json")) {
    let base;
    try {
      base = JSON.parse(before);
    } catch {
      return checks.join(" · ");
    }
    const draft = JSON.parse(after);
    if (base && typeof base === "object" && !Array.isArray(base)) {
      if (
        !draft ||
        typeof draft !== "object" ||
        Array.isArray(draft) ||
        Object.keys(base).some((k) => !Object.hasOwn(draft, k))
      )
        throw Error(file + " · JSON-Schlüssel entfernt.");
      checks.push("Obere JSON-Schlüssel erhalten");
    }
  } else if (/\.(?:[mc]?js|jsx|tsx?)$/.test(file)) {
    const declarations = (text: string) =>
      new Set(
        Array.from(
          text.matchAll(
            /\bexport\s+(?:async\s+)?(?:function|class|const|let|var|interface|type|enum)\s+([\w$]+)/g,
          ),
          (m) => m[1],
        ),
      );
    const next = declarations(after),
      names = declarations(before);
    for (const name of names)
      if (!next.has(name)) throw Error(file + " · Export fehlt: " + name);
    if (names.size)
      checks.push(names.size + " Exportnamen erhalten (Textprüfung)");
  }
  return checks.join(" · ");
}

function group(pr: Project, action: string, p: any) {
  if (git(pr.root, "rev-parse", "HEAD").trim() !== pr.head)
    throw Error("HEAD geändert. Projekt erneut öffnen.");
  if (action === "ws.groupPreview") {
    pr.groupPending = undefined;
    if (
      !Array.isArray(p.files) ||
      p.files.length < 2 ||
      p.files.length > 4 ||
      new Set(p.files.map((x: any) => x.file)).size !== p.files.length
    )
      throw Error("Zwei bis vier unterschiedliche Dateien wählen.");
    const patches: Patch[] = [],
      previews = [];
    for (const item of p.files) {
      const { file, version } = item;
      const { text: before } = load(pr, file);
      if (hash(before) !== version) throw Error(file + " · Datei geändert.");
      validate(item.text);
      const after = before.includes("\r\n")
        ? item.text.replace(/\r?\n/g, "\r\n")
        : item.text;
      validate(after);
      const check = regression(file, before, after);
      patches.push({ file, before, after });
      previews.push({
        file,
        check,
        diff: before === after ? [] : diff(before, after),
      });
    }
    if (patches.every((c) => c.before === c.after))
      throw Error("Keine Änderung.");
    const approval = randomUUID();
    pr.groupPending = { approval, patches };
    return { approval, previews };
  }
  const batch =
    action === "ws.groupApply"
      ? pr.groupPending
      : action === "ws.groupUndo"
        ? pr.groupUndo
        : null;
  if (
    !batch ||
    !p.confirm ||
    p.confirm !== true ||
    p.approval !== batch.approval
  )
    throw Error("Freigabe fehlt.");
  const entries = batch.patches
    .map((c) => {
      const { path, text, mode } = load(pr, c.file);
      if (text !== c.before) throw Error(c.file + " · Datei geändert.");
      return {
        ...c,
        path,
        mode,
        temp: join(dirname(path), ".nexus-" + randomUUID()),
      };
    })
    .filter((c) => c.before !== c.after);
  // All files must pass validation before the first replacement.
  const staged = new Set<string>(),
    written: typeof entries = [];
  try {
    for (const c of entries) {
      writeFileSync(c.temp, c.after, { mode: c.mode, flag: "wx" });
      staged.add(c.temp);
    }
    for (const c of entries) {
      if (load(pr, c.file).text !== c.before)
        throw Error(c.file + " · Datei geändert.");
      renameSync(c.temp, c.path);
      staged.delete(c.temp);
      written.push(c);
    }
  } catch (e) {
    const failed = [];
    for (const c of written.reverse()) {
      try {
        if (load(pr, c.file).text !== c.after) throw Error();
        writeFileSync(c.temp, c.before, { mode: c.mode, flag: "wx" });
        staged.add(c.temp);
        renameSync(c.temp, c.path);
        staged.delete(c.temp);
      } catch {
        failed.push(c.file);
      }
    }
    if (failed.length)
      throw Error(
        "Rücknahme unvollständig. Dateien prüfen: " + failed.join(", "),
      );
    throw e;
  } finally {
    for (const temp of staged) rmSync(temp, { force: true });
  }
  pr.groupPending = undefined;
  pr.pending = undefined;
  pr.undo = undefined;
  pr.groupUndo =
    action === "ws.groupApply"
      ? {
          approval: randomUUID(),
          patches: entries.map((c) => ({
            file: c.file,
            before: c.after,
            after: c.before,
          })),
        }
      : undefined;
  return {
    undo: pr.groupUndo?.approval,
    files: entries.map((c) => ({ file: c.file, version: hash(c.after) })),
  };
}

function diff(before: string, after: string) {
  const a = before.split("\n"),
    b = after.split("\n");
  let i = 0,
    k = 0;
  while (i < a.length && a[i] === b[i]) i++;
  while (k < Math.min(a.length, b.length) - i && a.at(-1 - k) === b.at(-1 - k))
    k++;
  return [
    "@@ Zeile " + (i + 1) + " @@",
    ...a.slice(i, a.length - k).map((x) => "- " + x),
    ...b.slice(i, b.length - k).map((x) => "+ " + x),
  ];
}
// Node permissions alone do not sandbox arbitrary repository code. The child
// reads a temporary data copy and runs only these fixed assertions.
const assertions = `
const fs = require("node:fs");
const text=fs.readFileSync("draft.txt","utf8");
const {include,exclude}=JSON.parse(fs.readFileSync("rules.json","utf8"));
const checks=[];
if(include)checks.push({name:"Erwarteter Text vorhanden",passed:text.includes(include)});
if(exclude)checks.push({name:"Unerwünschter Text fehlt",passed:!text.includes(exclude)});
process.stdout.write(JSON.stringify(checks))
`;
function testDraft(pr: Project, p: any) {
  const pending = pr.pending;
  if (
    !pending ||
    p.approval !== pending.approval ||
    p.confirm !== true ||
    p.file !== pending.file
  )
    throw Error("Prüffreigabe fehlt.");
  if (load(pr, p.file).text !== pending.before) throw Error("Datei geändert.");
  const { include = "", exclude = "" } = p;
  if (
    ![include, exclude].every(
      (x) => typeof x === "string" && x.length <= 1000,
    ) ||
    (!include.trim() && !exclude.trim())
  )
    throw Error("Prüfkriterium fehlt.");
  pending.failedCheck = true;
  const start = Date.now(),
    dir = mkdtempSync(join(tmpdir(), "nexus-forge-"));
  try {
    writeFileSync(join(dir, "draft.txt"), pending.after, {
      flag: "wx",
      mode: 0o600,
    });
    writeFileSync(
      join(dir, "rules.json"),
      JSON.stringify({ include, exclude }),
      { flag: "wx", mode: 0o600 },
    );
    const checks = JSON.parse(
      execFileSync(
        process.execPath,
        [
          "--permission",
          "--allow-fs-read=" + dir,
          "--max-old-space-size=48",
          "-e",
          assertions,
        ],
        {
          cwd: dir,
          env: { SystemRoot: process.env.SystemRoot },
          encoding: "utf8",
          stdio: ["ignore", "pipe", "ignore"],
          maxBuffer: 4096,
          timeout: 3000,
          windowsHide: true,
        },
      ),
    );
    pending.failedCheck =
      !checks.length || checks.some((c: any) => c.passed !== true);
    return {
      checks,
      passed: !pending.failedCheck,
      version: hash(pending.after),
      ms: Date.now() - start,
    };
  } catch {
    throw Error(
      "Isolierter Prüflauf fehlgeschlagen. Node.js 24 oder 26 prüfen.",
    );
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
export async function workspace(action: string, p: any): Promise<any> {
  if (action === "ws.open") {
    const root = p.root;
    checkRoot(root);
    const head = git(root, "rev-parse", "HEAD").trim();
    const files = git(root, "ls-tree", "-r", "--name-only", "-z", head)
      .split("\0")
      .filter(
        (x) =>
          /^(?:[\w-][\w .-]*\/)*[\w-][\w .-]*\.(?:[cm]?js|tsx?|jsx|css|html|md|json|py)$/.test(
            x,
          ) &&
          !/(?:secret|token|password|credential|private|auth|node_modules|package-lock|config|profiles|key\.json)/i.test(
            x,
          ),
      )
      .slice(0, 1000);
    const id = randomUUID();
    if (projects.size >= 12) projects.delete(projects.keys().next().value!);
    projects.set(id, { root, files, head });
    return {
      id,
      files,
      head,
      branches: git(root, "branch", "--no-color", "--list").trim(),
      history: git(
        root,
        "log",
        "--no-show-signature",
        "-6",
        "--format=%h %s",
      ).trim(),
    };
  }
  const pr = projects.get(p.id);
  if (!pr) throw Error("Projekt erneut öffnen.");
  if (action.startsWith("ws.group")) return group(pr, action, p);
  const { path, text, mode } = load(pr, p.file);
  if (action === "ws.read") {
    const ref = pr.head + ":" + p.file;
    let changes: string[] | undefined;
    if (Number(git(pr.root, "cat-file", "-s", ref)) <= 48000) {
      const base = git(pr.root, "cat-file", "blob", ref);
      validate(base);
      changes = base === text ? [] : diff(base, text);
    }
    return {
      changes,
      text,
      version: hash(text),
      undo: pr.undo && pr.undo.file === p.file ? pr.undo.approval : null,
    };
  }
  if (git(pr.root, "rev-parse", "HEAD").trim() !== pr.head)
    throw Error("HEAD geändert. Projekt erneut öffnen.");
  if (action === "ws.test") return testDraft(pr, p);
  if (action === "ws.preview") {
    validate(p.text);
    if (p.version !== hash(text)) throw Error("Datei geändert. Neu laden.");
    const after = text.includes("\r\n")
      ? p.text.replace(/\r?\n/g, "\r\n")
      : p.text;
    validate(after);
    if (text === after) throw Error("Keine Änderung.");
    const check = regression(p.file, text, after);
    const approval = randomUUID();
    pr.pending = { before: text, after, file: p.file, approval };
    return { approval, check, diff: diff(text, after) };
  }
  const change =
    action === "ws.apply" ? pr.pending : action === "ws.undo" ? pr.undo : null;
  if (
    !change ||
    p.confirm !== true ||
    p.approval !== change.approval ||
    change.file !== p.file ||
    text !== change.before
  )
    throw Error("Freigabe fehlt oder Datei geändert.");
  if (change.failedCheck)
    throw Error(
      "Prüfung fehlgeschlagen. Entwurf korrigieren oder erneut prüfen.",
    );
  const temp = join(dirname(path), ".nexus-" + randomUUID());
  writeFileSync(temp, change.after, { flag: "wx", mode });
  try {
    if (load(pr, p.file).text !== text) throw Error("Datei geändert.");
    renameSync(temp, path);
  } catch (e) {
    unlinkSync(temp);
    throw e;
  }
  pr.groupPending = undefined;
  pr.groupUndo = undefined;
  pr.pending = undefined;
  pr.undo =
    action === "ws.apply"
      ? {
          file: p.file,
          approval: randomUUID(),
          before: change.after,
          after: text,
        }
      : undefined;
  return {
    text: change.after,
    version: hash(change.after),
    undo: pr.undo?.approval,
    previous: hash(text),
  };
}
