import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { company } from "../company.ts";

function setup() {
  const db = new DatabaseSync(":memory:");
  const c = company(db);
  const ceo = c.state().agents[0]!;
  c.act("agent", { ...ceo, edit: true, memory: true });
  return { db, ...c };
}

test("reopening organization preserves user profiles, restrictions and hierarchy", () => {
  const { db, state, act, context } = setup();
  assert.equal(state().agents.length, 53);
  const agent = {
    name: "NOVA",
    role: "Tutor",
    department: "Education",
    supervisor: "CKO",
    enabled: false,
  };
  act("agent", agent);
  assert.equal(company(db).state().agents.length, 54);
  assert.throws(() => context("lesson", "", "NOVA"), /deaktiviert/);
  assert.throws(
    () =>
      act("agent", { ...agent, name: "CKO", edit: true, supervisor: "NOVA" }),
    /Zirkuläre/,
  );
  assert.throws(() =>
    act("agent", { ...agent, name: "OWNER2", supervisor: "missing" }),
  );
  assert.throws(() => act("agent", agent), /vergeben/);
});

test("verified project and profile scoped recall, changes, provenance and deletion", () => {
  const { state, act, context } = setup();
  act("project", { name: "NOVA", goal: "Lernen" });
  const note = {
    source: "Dokumentation",
    content: "Lineare Analyse",
    agent: "CEO",
    project: "NOVA",
  };
  act("memory", note);
  const id = state().memories[0]!.id;
  assert.equal(context("Lineare", "NOVA", "CEO"), "");
  act("memory", { ...note, id, verified: true });
  assert.equal(context("Lineare", "", "CEO"), "");
  const cko = state().agents.find((a) => a.name === "CKO");
  act("agent", { ...cko, edit: true, memory: true });
  assert.equal(context("Lineare", "NOVA", "CKO"), "");
  assert.match(context("Lineare", "NOVA", "CEO"), /Dokumentation/);
  assert.throws(() => context("Lineare", "PATH", "CEO"));
  act("memory", {
    ...note,
    id,
    content: "Diskrete Mathematik",
    verified: true,
  });
  assert.equal(context("Lineare", "NOVA", "CEO"), "");
  assert.match(context("Diskret", "NOVA", "CEO"), /Mathematik/);
  assert.equal((act("history", { id }) as any[]).length, 2);
  act("forget", { id });
  assert.equal((act("history", { id }) as any[]).length, 0);
  assert.equal(context("Diskret", "NOVA", "CEO"), "");
});

test("default deny, budget, deduplication and credential screening", () => {
  const { act, context } = setup();
  for (let i = 0; i < 12; i++)
    act("memory", {
      source: "Manual",
      verified: true,
      content: "Budget " + (i % 4) + "X".repeat(800),
    });
  assert.equal(context("Budget", "", "CKO"), "");
  const s = context('Budget ""* OR NOT', "", "CEO");
  assert.ok(s.length < 2600);
  assert.equal(s.match(/Budget/g)?.length, 3);
  assert.throws(() =>
    act("memory", { source: "Test", content: "sk-" + "f".repeat(30) }),
  );
});
