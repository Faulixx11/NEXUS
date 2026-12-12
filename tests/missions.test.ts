import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { setTimeout as wait } from "node:timers/promises";
import { scheduler, checkDag, verifyReport } from "../missions.ts";

const setup = () => scheduler(new DatabaseSync(":memory:"));
async function settle(queue: ReturnType<typeof scheduler>) {
  for (let i = 0; i < 200; i++) {
    const current = queue.list();
    if (current.every((m) => m.status !== "running")) return current;
    await wait(25);
  }
  throw Error("Zeitlimit");
}

test("DAG rejects missing, duplicate and circular dependencies", () => {
  const a = { id: "a", deps: ["b"] },
    b = { id: "b", deps: ["a"] };
  assert.throws(() => checkDag([a]));
  assert.throws(() => checkDag([a, b]));
  assert.throws(() => checkDag([a, a]));
  checkDag([a, { ...b, deps: [] }]);
});

test("Parallel tasks, evidence, integration and owner approval", async () => {
  const s = setup();
  s.create("REQ-01: Export muss funktionieren.\nWelches Format?", "Test");
  const [m] = s.list();
  assert.equal(m.tasks.filter((t) => t.status === "running").length, 2);
  assert.equal(m.tasks[2].status, "waiting");
  assert.throws(() => s.act(m.id, "approve"));
  const [review] = await settle(s);
  assert.equal(review.status, "review");
  assert.match(review.report, /Z\. 2 · Welches Format/);
  assert.equal(verifyReport(review), true);
  assert.equal(verifyReport({ ...review, text: "Geändert" }), false);
  assert.equal(verifyReport({ ...review, report: "" }), false);
  s.act(m.id, "approve");
  assert.equal(s.list()[0].status, "completed");
  assert.throws(() => s.act(m.id, "approve"));
});

test("Two global worker slots, cancellation, pause, resume, rejection", async () => {
  const s = setup();
  s.create("eins", "");
  s.create("zwei", "");
  const [second, first] = s.list();
  assert.equal(
    second.tasks.every((t) => t.status === "waiting"),
    true,
  );
  s.act(first.id, "pause");
  s.act(second.id, "cancel");
  s.act(first.id, "resume");
  const [cancelled, review] = await settle(s);
  assert.equal(cancelled.status, "cancelled");
  assert.equal(review.status, "review");
  s.act(first.id, "reject");
  assert.throws(() => s.act(first.id, "resume"));
  assert.equal(s.list()[1].status, "rejected");
});

test("Recovery pauses interrupted work and retains results", async () => {
  const db = new DatabaseSync(":memory:");
  const s = scheduler(db);
  s.create("Wiederaufnahme", "Test");
  const [done] = await settle(s);
  db.exec(
    `UPDATE mission_audits SET data=json_set(data,'$.status','running','$.tasks[3].status','waiting')`,
  );
  const restarted = scheduler(db);
  assert.equal(restarted.list()[0].status, "paused");
  restarted.act(done.id, "resume");
  const [result] = restarted.list();
  assert.equal(result.status, "review");
  assert.equal(result.report, done.report);
  assert.equal(
    result.events.filter((x) => x.action === "stats started").length,
    1,
  );
});

test("Validation and failed evidence gate", async () => {
  const db = new DatabaseSync(":memory:");
  const s = scheduler(db);
  assert.throws(() => s.create("", ""));
  assert.throws(() => s.create("X".repeat(100001), ""));
  s.create("Wichtig", "");
  db.exec(`UPDATE mission_audits SET data=json_set(data,'$.sha256','invalid')`);
  const [m] = await settle(s);
  assert.equal(m.status, "failed");
  assert.throws(() => s.act(m.id, "approve"));
});
