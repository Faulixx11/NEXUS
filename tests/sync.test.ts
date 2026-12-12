import { test } from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import {
  mkdtempSync,
  mkdirSync,
  writeFileSync,
  rmSync,
  readFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { repository, sync } from "../sync.ts";

test("Lokales Git-Fixture: Clone, Offline, Bestätigung, Fast Forward und Schutz", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "NEXUS (Git) "));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const source = join(root, "source"),
    dir = join(root, "app");
  mkdirSync(join(source, "dist"), { recursive: true });
  const run = (cwd: string, ...args: string[]) =>
    execFileSync(
      "git",
      [
        "-c",
        "protocol.allow=never",
        "-c",
        "protocol.file.allow=always",
        "-c",
        "user.name=Test",
        "-c",
        "user.email=test@example.invalid",
        ...args,
      ],
      { cwd, encoding: "utf8", stdio: "pipe" },
    ).trim();
  run(source, "init", "-b", "main");
  for (const name of [
    "dist/index.html",
    "START-NEXUS.cmd",
    "server.ts",
    "package.json",
  ])
    writeFileSync(join(source, name), "one");
  run(source, "add", "-f", ".");
  run(source, "commit", "-m", "first");
  let calls = 0;
  const fixture = (cwd: string, ...args: string[]) => {
    if (args[0] === "clone") {
      assert.equal(args.at(-2), repository);
      args[args.length - 2] = source;
      run(cwd, ...args);
      return run(
        join(cwd, args.at(-1)!),
        "remote",
        "set-url",
        "origin",
        repository,
      );
    }
    if (args[0] === "fetch") {
      calls++;
      args[3] = source;
    }
    return run(cwd, ...args);
  };
  const answers =
    (...a: boolean[]) =>
    async () =>
      a.shift() ?? false;
  assert.ok(await sync(root, answers(true, true), fixture));
  assert.ok(await sync(root, answers(false, true), fixture));
  assert.equal(calls, 0);
  writeFileSync(join(source, "server.ts"), "two");
  run(source, "commit", "-am", "next");
  await sync(root, answers(true, false, false), fixture);
  assert.equal(readFileSync(join(dir, "server.ts"), "utf8"), "one");
  await sync(root, answers(true, true, false), fixture);
  assert.equal(readFileSync(join(dir, "server.ts"), "utf8"), "two");
  writeFileSync(join(dir, "server.ts"), "local");
  await assert.rejects(
    sync(root, answers(true, true), fixture),
    /Lokale Änderungen/,
  );
  run(dir, "remote", "set-url", "origin", "https://example.invalid/");
  await assert.rejects(sync(root, answers(true), fixture), /Adresse/);
});

test("Öffentlicher Einzelstarter und TypeScript verwenden denselben Ursprung", () => {
  const cmd = readFileSync(
    new URL("../START-GITHUB.cmd", import.meta.url),
    "utf8",
  );
  assert.equal(repository, "https://github.com/Faulixx11/NEXUS.git");
  assert.ok(cmd.includes("REPO=" + repository));
  assert.ok(cmd.includes("GIT_TERMINAL_PROMPT=0"));
  assert.ok(cmd.includes("git merge --ff-only --no-overwrite-ignore"));
  assert.ok(!cmd.includes("sync.ts"));
  for (const [, js] of cmd.matchAll(/^node -e "([^"]+)"/gm))
    assert.doesNotThrow(() => new Function(js));
});
