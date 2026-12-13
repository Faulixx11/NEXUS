import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { codex, checkTurn, threadRequest } from "../codex.ts";

const available = spawnSync("codex", ["--version"]).status === 0;

test(
  "Local Codex handshake, catalog and ephemeral thread without credentials or inference",
  { skip: available ? false : "Codex binary unavailable" },
  async () => {
    const probe = await codex(
      "probe",
      {},
      () => assert.fail(),
      new AbortController().signal,
    );
    assert.equal(probe.provider, "openai_chatgpt_plan");
    assert.equal(probe.sandbox.type, "readOnly");
    assert.equal(probe.sandbox.networkAccess, false);
    assert.ok(probe.catalog.length > 0);
    for (const m of probe.catalog) {
      assert.ok(m.id);
      assert.ok(Array.isArray(m.efforts));
    }
  },
);

test("Pre-cancelled Codex calls do not launch a child process", async () => {
  await assert.rejects(
    codex("models", {}, () => assert.fail(), AbortSignal.abort()),
    { name: "AbortError" },
  );
});

test("Only completed turns without errors succeed", () => {
  checkTurn({ status: "completed", error: null });
  for (const status of ["inProgress", "failed", "interrupted", undefined])
    assert.throws(() => checkTurn({ status }));
  assert.throws(
    () =>
      checkTurn({ status: "completed", error: { message: "do not disclose" } }),
    /fehlgeschlagen/,
  );
  assert.throws(
    () =>
      checkTurn({
        status: "failed",
        error: { codexErrorInfo: "modelNotFound" },
      }),
    /Modell/,
  );
});

test("Codex limit events map to retry barrier without exposing server text", () => {
  for (const codexErrorInfo of [
    "usageLimitExceeded",
    "rateLimitExceeded",
    { httpConnectionFailed: { httpStatusCode: 429 } },
  ])
    assert.throws(
      () =>
        checkTurn({
          status: "failed",
          error: { codexErrorInfo, message: "secret" },
        }),
      (e: any) => e.status === 429 && !e.message.includes("secret"),
    );
});

test("FORGE: opt-in persistence, explicit resume and safe defaults", () => {
  const ordinary = threadRequest("/work", "fixture", false);
  assert.equal(ordinary.method, "thread/start");
  assert.equal(
    "ephemeral" in ordinary.params && ordinary.params.ephemeral,
    true,
  );
  const fresh = threadRequest("/work", "fixture", true);
  assert.equal("ephemeral" in fresh.params && fresh.params.ephemeral, false);
  const resume = threadRequest("/work", "fixture", true, "thread-1");
  assert.equal(resume.method, "thread/resume");
  assert.equal(
    "threadId" in resume.params && resume.params.threadId,
    "thread-1",
  );
  assert.equal(resume.params.sandbox, "read-only");
  assert.equal(resume.params.approvalPolicy, "never");
  assert.throws(() => threadRequest("/work", "fixture", true, "../../x"));
  assert.throws(() => threadRequest("/work", "fixture", false, "thread-1"));
});
