import test from "node:test";
import assert from "node:assert/strict";
import { workspace } from "../workspace.ts";
import {
  mkdtempSync,
  writeFileSync,
  readFileSync,
  rmSync,
  symlinkSync,
  unlinkSync,
  realpathSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { execFileSync } from "node:child_process";
test("isolated repository: syntax, review, approval, conflict, rollback and paths", async (t) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "nexus-repo-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const git = (...args: string[]) =>
    execFileSync(
      "git",
      [
        "-c",
        "user.name=NEXUS",
        "-c",
        "user.email=test@example.invalid",
        "-c",
        "commit.gpgsign=false",
        "-c",
        "core.hooksPath=",
        ...args,
      ],
      { stdio: ["ignore", "pipe", "ignore"], cwd: root },
    );
  git("init", "-q");
  const file = "add.mjs",
    path = join(root, file),
    before = "export const add=(a,b)=>a-b",
    text = "export const add=(a,b)=>a+b";
  writeFileSync(path, before);
  writeFileSync(join(root, "secret.json"), "{}");
  git("add", ".");
  git("commit", "-qm", "fixture");
  const { id, files } = await workspace("ws.open", { root });
  assert.deepEqual(files, [file]);
  await assert.rejects(workspace("ws.read", { id, file: "../private.md" }));
  const { version } = await workspace("ws.read", { id, file });
  await assert.rejects(
    workspace("ws.preview", { id, file, version, text: "const !" }),
    /Syntax/,
  );
  const { approval, diff } = await workspace("ws.preview", {
    id,
    file,
    version,
    text,
  });
  assert.deepEqual(diff.slice(1), ["- " + before, "+ " + text]);
  await assert.rejects(workspace("ws.apply", { id, file, approval }));
  const params = { id, file, approval, confirm: true };
  await assert.rejects(
    workspace("ws.test", { ...params, include: "a+b", confirm: false }),
    /Freigabe|freigabe/,
  );
  const bad = await workspace("ws.test", { ...params, include: "a-b" });
  assert.equal(bad.passed, false);
  await assert.rejects(workspace("ws.apply", params), /Prüfung/);
  const report = await workspace("ws.test", {
    ...params,
    include: "a+b",
    exclude: "a-b",
  });
  assert.equal(report.passed, true);
  assert.equal(report.checks.length, 2);
  assert.equal(readFileSync(path, "utf8"), before);
  const { undo } = await workspace("ws.apply", params);
  assert.equal(readFileSync(path, "utf8"), text);
  assert.equal(
    (await import("data:text/javascript," + encodeURIComponent(text))).add(
      2,
      3,
    ),
    5,
  );
  await assert.rejects(workspace("ws.apply", params));
  await workspace("ws.undo", { ...params, approval: undo });
  assert.equal(readFileSync(path, "utf8"), before);
  const next = await workspace("ws.preview", { id, file, version, text });
  writeFileSync(path, "// external change");
  await assert.rejects(
    workspace("ws.apply", { ...params, approval: next.approval }),
  );
  if (process.platform !== "win32") {
    unlinkSync(path);
    symlinkSync(join(root, "secret.json"), path);
    await assert.rejects(workspace("ws.read", { id, file }));
  }
});

test("multi-file isolation, static regressions, explicit approval, conflict, rollback", async (t) => {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "nexus-group-")));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const a = "sum.js",
    b = "meta.json";
  const save = (file: string, text: string) =>
    writeFileSync(join(root, file), text);
  const read = (file: string) => readFileSync(join(root, file), "utf8");
  const original = "export const sum=(x,y)=>x-y",
    meta = '{"version":1}';
  save(a, original);
  save(b, meta);
  const git = (...args: string[]) =>
    execFileSync(
      "git",
      [
        "-c",
        "user.name=test",
        "-c",
        "user.email=test@example.invalid",
        "-c",
        "core.hooksPath=",
        "-c",
        "commit.gpgsign=false",
        ...args,
      ],
      { cwd: root, stdio: "ignore" },
    );
  git("init", "-q");
  git("add", ".");
  git("commit", "-qm", "fixture");
  const { id } = await workspace("ws.open", { root });
  const files = [
    {
      file: a,
      version: (await workspace("ws.read", { id, file: a })).version,
      text: "export const sum=(x,y)=>x+y",
    },
    {
      file: b,
      version: (await workspace("ws.read", { id, file: b })).version,
      text: '{"version":2}',
    },
  ];
  const preview = (list = files) =>
    workspace("ws.groupPreview", { id, files: list });
  await assert.rejects(
    preview([{ ...files[0], text: "export const n=2" }, files[1]]),
    /Export/,
  );
  await assert.rejects(
    preview([files[0], { ...files[1], text: "{}" }]),
    /JSON/,
  );
  await assert.rejects(preview([files[0], files[0]]));
  await assert.rejects(
    preview([files[0], { ...files[1], file: "../meta.json" }]),
  );
  const { approval, previews } = await preview();
  assert.equal(previews.length, 2);
  const apply = (confirm = true) =>
    workspace("ws.groupApply", { id, approval, confirm });
  await assert.rejects(apply(false));
  assert.equal(read(a), original);
  assert.equal(read(b), meta);
  save(b, "{}");
  await assert.rejects(apply(), /geändert/);
  assert.equal(read(a), original);
  save(b, meta);
  const { undo } = await apply();
  assert.equal(read(a), files[0].text);
  assert.equal(read(b), files[1].text);
  await assert.rejects(apply());
  const rollback = () =>
    workspace("ws.groupUndo", { id, approval: undo, confirm: true });
  save(b, "{}");
  await assert.rejects(rollback());
  assert.equal(read(a), files[0].text);
  save(b, files[1].text);
  await rollback();
  assert.equal(read(a), original);
  assert.equal(read(b), meta);
  await assert.rejects(rollback());
});
