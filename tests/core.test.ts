import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { route, archive } from "../core.ts";
import { delegate } from "../team.ts";
test("Kontokatalog, Modus und manuelle Grenzen", () => {
  const models = [{ id: "fixture", efforts: ["high", "low"] }];
  assert.equal(
    route("Repo debug", { runtime: "Auto" }, models).runtime,
    "Codex",
  );
  assert.equal(route("Hallo", { runtime: "Auto" }, models).effort, "low");
  assert.equal(route("Beweis", { runtime: "Auto" }, models).effort, "high");
  assert.equal(
    route("Beweis", { runtime: "GPT", mode: "Eco" }, models).effort,
    "low",
  );
  assert.throws(() =>
    route("Hallo", { runtime: "GPT", effort: "unknown" }, models),
  );
  assert.throws(() =>
    route("Hallo", { runtime: "GPT", mode: "Manual" }, models),
  );
});
test("Chatverzweigung, Löschung, Limit und Recovery", () => {
  const db = new DatabaseSync(":memory:"),
    a = archive(db);
  const id = a.change("new", {})!;
  a.add(id, "user", "Beispiel", "Owner");
  const second = a.change("branch", { id })!;
  a.change("delete", { id });
  a.set("limit", "paused");
  a.set("pending", second);
  const restored = archive(db);
  assert.equal(restored.history(second)[0].content, "Beispiel");
  assert.equal(restored.history(id).length, 0);
  assert.equal(restored.get("pending"), "");
  assert.equal(restored.get("limit"), "paused");
  db.close();
});
const roles = ["CEO", "Requirements Auditor", "Software Architect"].map(
  (name) => ({ name, enabled: true, instructions: "" }),
);
test("Team verknüpft zwei begrenzte Ergebnisse", async () => {
  const result = await delegate(
    "Software",
    roles,
    new AbortController().signal,
    async (name) => name + "x".repeat(5000),
  );
  assert.match(result, /Software Architect/);
  assert.match(result, /Requirements Auditor/);
  assert.ok(result.length < 7500);
});
test("Team stoppt bei Limit oder deaktiviertem Profil", async () => {
  let aborted = false;
  await assert.rejects(
    delegate(
      "Software",
      roles,
      new AbortController().signal,
      async (name, _, signal) => {
        if (name === "Software Architect") throw Error("429");
        return new Promise<string>((resolve) =>
          signal.addEventListener("abort", () => {
            aborted = true;
            resolve("");
          }),
        );
      },
    ),
    /429/,
  );
  assert.ok(aborted);
  await assert.rejects(
    delegate(
      "Software",
      roles.slice(1),
      new AbortController().signal,
      async () => "x",
    ),
    /deaktiviert/,
  );
});
test("Migration v1 erhält Nachrichten und ergänzt Feedback", () => {
  const db = new DatabaseSync(":memory:");
  db.exec(
    "CREATE TABLE messages(n INTEGER PRIMARY KEY,chat TEXT,role TEXT,content TEXT,source TEXT); INSERT INTO messages VALUES(1,'id','assistant','alt','GPT'); CREATE TABLE config(k TEXT PRIMARY KEY,v TEXT); PRAGMA user_version=1",
  );
  const a = archive(db);
  assert.equal(a.history("id")[0].content, "alt");
  assert.equal(a.history("id")[0].rating, null);
  assert.equal(db.prepare("PRAGMA user_version").get()?.user_version, 2);
  db.close();
});
