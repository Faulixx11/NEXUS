import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, renameSync } from "node:fs";
import { join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { createInterface } from "node:readline/promises";

export const repository = "https://github.com/Faulixx11/NEXUS.git";
type Git = (cwd: string, ...args: string[]) => string;
type Confirm = (question: string) => Promise<boolean>;
const git: Git = (cwd, ...args) => {
  const result = spawnSync(
    "git",
    [
      "-c",
      "http.followRedirects=false",
      "-c",
      "credential.helper=",
      "-c",
      "http.extraHeader=",
      "-c",
      "credential.interactive=false",
      "-c",
      "protocol.allow=never",
      "-c",
      "protocol.https.allow=always",
      ...args,
    ],
    {
      cwd,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
      env: {
        ...process.env,
        GIT_TERMINAL_PROMPT: "0",
        GCM_INTERACTIVE: "Never",
      },
    },
  );
  if (result.status !== 0)
    throw Error("Git fehlgeschlagen. Netzwerk und lokalen Stand prüfen.");
  return result.stdout.trim();
};
const release = [
  "START-NEXUS.cmd",
  "server.ts",
  "dist/index.html",
  "package.json",
];
function check(ok: unknown, msg: string): asserts ok {
  if (!ok) throw Error(msg);
}
function status(dir: string, run: Git) {
  check(existsSync(join(dir, ".git")), "Kein lokales Repository");
  check(
    run(dir, "remote", "get-url", "--all", "origin") === repository &&
      run(dir, "config", "--get-all", "remote.origin.url") === repository,
    "Repository-Adresse abweichend",
  );
  check(
    run(dir, "branch", "--show-current") === "main",
    "Nur Zweig main unterstützt",
  );
  check(
    !run(dir, "status", "--porcelain", "--untracked-files=normal"),
    "Lokale Änderungen vorhanden. Keine Aktualisierung.",
  );
  const head = run(dir, "rev-parse", "HEAD");
  check(/^[0-9a-f]{40}$/.test(head), "Commit ungültig");
  return head;
}
function validate(dir: string, run: Git, commit: string) {
  const files = run(dir, "ls-tree", "-r", commit, "--", ...release).split("\n");
  check(
    release.every((name) =>
      files.some(
        (line) => line.startsWith("100") && line.endsWith("\t" + name),
      ),
    ),
    "Release unvollständig",
  );
}
export async function sync(base: string, confirm: Confirm, run: Git = git) {
  const dir = join(base, "app");
  if (!existsSync(dir)) {
    if (
      !(await confirm(
        "Öffentliches Repository " + repository + " auf main klonen?",
      ))
    )
      return false;
    mkdirSync(base, { recursive: true });
    check(
      run(base, "ls-remote", "--get-url", repository) === repository,
      "Git-URL wird umgeschrieben. Konfiguration prüfen.",
    );
    const temp = "clone-" + randomUUID();
    run(
      base,
      "clone",
      "--branch",
      "main",
      "--single-branch",
      "--no-tags",
      "--no-recurse-submodules",
      "--",
      repository,
      temp,
    );
    const staging = join(base, temp);
    validate(staging, run, status(staging, run));
    renameSync(staging, dir);
  } else {
    const before = status(dir, run);
    if (
      await confirm("Aktualisierungen bei GitHub abrufen? Nein startet lokal.")
    ) {
      let fetched = false;
      try {
        run(
          dir,
          "fetch",
          "--no-tags",
          "--no-recurse-submodules",
          "origin",
          "refs/heads/main",
        );
        fetched = true;
      } catch {
        if (
          !(await confirm(
            "Abruf fehlgeschlagen. Vorhandene Version offline starten?",
          ))
        )
          return false;
      }
      if (fetched) {
        const target = run(dir, "rev-parse", "FETCH_HEAD");
        check(/^[0-9a-f]{40}$/.test(target), "Remote-Commit ungültig");
        if (target !== before) {
          run(dir, "merge-base", "--is-ancestor", before, target);
          validate(dir, run, target);
          const changes = run(dir, "diff", "--shortstat", before, target);
          if (
            await confirm(
              before +
                " → " +
                target +
                "\n" +
                changes +
                "\nNEXUS zuerst stoppen. Aktualisierung übernehmen?",
            )
          ) {
            check(status(dir, run) === before, "Lokaler Stand wurde geändert");
            run(
              dir,
              "merge",
              "--ff-only",
              "--no-overwrite-ignore",
              "--no-edit",
              target,
            );
            check(
              status(dir, run) === target,
              "Aktualisierung nicht bestätigt",
            );
          }
        }
      }
    }
  }
  const commit = status(dir, run);
  validate(dir, run, commit);
  return confirm("Lokale Version " + commit.slice(0, 12) + " starten?");
}
async function main() {
  const local = process.env.LOCALAPPDATA;
  check(local, "LOCALAPPDATA fehlt");
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    if (
      await sync(join(local, "NEXUS-GitHub"), async (q) =>
        /^j$/i.test((await rl.question(q + " [j/N] ")).trim()),
      )
    )
      process.exitCode = 10;
  } finally {
    rl.close();
  }
}
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename)
  await main().catch((e) => {
    console.error(e.message);
    process.exitCode = 1;
  });
