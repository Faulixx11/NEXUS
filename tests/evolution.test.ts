import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { archive } from "../core.ts";
import { company } from "../company.ts";
import { engine } from "../runs.ts";
import { observations, orchestrate, correctionDraft } from "../intelligence.ts";

test("Evidenz wirkt nur für passende Aufgaben und nach Freigabe. Manuelle Vorgaben gewinnen.", async () => {
  const db = new DatabaseSync(":memory:"),
    store = archive(db),
    org = company(db);
  const agent = "Backend Developer";
  const id = store.change("new", { agent })!;
  const text = "Entwirf eine Software";
  const calls: any[] = [];
  const mock = async (
    action: string,
    p: any,
    delta: (text: string) => void,
  ) => {
    if (action === "models")
      return ["a", "b"].map((id) => ({ id, efforts: ["low", "high"] }));
    calls.push(p);
    delta("Antwort");
  };
  const runs = engine(db, store, org, mock, mock);
  for (let i = 0; i < 3; i++) {
    await runs.start(
      { id, text, runtime: "GPT", model: "b", effort: "high" },
      () => {},
    );
    store.change("rate", { id, n: store.history(id).at(-1)?.n, rating: 1 });
  }
  const data = {
    adaptive: true,
    agents: org.state().agents,
    rules: {},
    observations: observations(db) as any,
  };
  const plan = orchestrate(text, false, data);
  assert.equal(plan[0][0], agent);
  assert.deepEqual(plan[1].slice(2), [agent]);
  assert.equal(
    orchestrate(text, false, { ...data, adaptive: false })[0][0],
    "Software Architect",
  );
  assert.equal(
    orchestrate("@Software Architect: Code", false, data)[0][0],
    "Software Architect",
  );
  store.set("adaptive", "yes");
  await runs.start({ id, text, runtime: "Auto", persistent: true }, () => {});
  assert.equal(calls.at(-1).model, "b");
  assert.equal(calls.at(-1).effort, "high");
  assert.equal(calls.at(-1).persistent, undefined);
  await runs.start({ id, text, runtime: "GPT", model: "a" }, () => {});
  assert.equal(calls.at(-1).model, "a");
  await runs.start({ id, text: "Plane ein Design", runtime: "GPT" }, () => {});
  assert.equal(calls.at(-1).model, "a");
  await runs.start({ id, text, runtime: "Codex", persistent: true }, () => {});
  assert.equal(calls.at(-1).chatId, id);
  assert.equal(calls.at(-1).persistent, true);
  assert.match(
    correctionDraft({ agent, task: "Beispiel", answer: 42 }, "Beleg fehlt"),
    /#42[\s\S]*Beleg fehlt/,
  );
  db.close();
});
