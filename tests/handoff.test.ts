import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { archive } from "../core.ts";
import { company } from "../company.ts";
import { handoffs } from "../handoff.ts";
function setup() {
  const db = new DatabaseSync(":memory:");
  const store = archive(db),
    org = company(db);
  const api = handoffs(db, store, org);
  const id = store.change("new", { agent: "CEO", project: "Test" })!;
  return { db, store, org, api, id };
}
test("Manuelle Übergabe mit Abhängigkeiten, Neustart und CEO-Bericht", () => {
  const { db, store, org, api, id } = setup();
  api.create(id, "Architektur und Testplan");
  const [architect, tester, audit, ceo] = api.list()[0].steps;
  assert.equal(ceo.id, id);
  assert.equal(tester.prompt, "");
  assert.throws(() => api.accept(id, "verfrüht"));
  assert.throws(() => api.create(id, "zweiter Lauf"));
  api.accept(architect.id, "Plan A");
  assert.throws(() => api.accept(architect.id, "Duplikat"));
  const resumed = handoffs(db, store, org);
  assert.match(resumed.list()[0].steps[1].prompt, /Plan A/);
  resumed.accept(tester.id, "Prüfung");
  resumed.accept(audit.id, "Offene Punkte");
  assert.match(resumed.list()[0].steps[3].prompt, /Offene Punkte/);
  resumed.accept(id, "Bericht");
  assert.ok(resumed.list()[0].done);
  assert.equal(store.history(id).at(-1)?.content, "Bericht");
  db.close();
});
test("Manuelle Übergabe prüft Profile vor Start und Import", () => {
  const { db, store, org, api, id } = setup();
  assert.throws(() => api.create(id, "@Unbekannt: Text"));
  assert.equal(store.state().chats.length, 1);
  api.create(id, "Software");
  const first = api.list()[0].steps[0];
  org.act("agent", {
    ...org.state().agents.find((a) => a.name === first.agent),
    enabled: false,
    edit: true,
  });
  assert.equal(api.list()[0].steps[0].prompt, "");
  assert.throws(() => api.accept(first.id, "Gesperrt"));
  db.close();
});
