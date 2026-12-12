import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { archive } from "../core.ts";
import { company } from "../company.ts";
import { engine } from "../runs.ts";
function setup() {
  const db = new DatabaseSync(":memory:"),
    store = archive(db),
    org = company(db);
  const id = store.change("new", { agent: "CEO" });
  const request = { id, runtime: "CEO-Team", text: "Software für eine Schule" };
  return { db, store, org, id, request };
}
test("CEO: Teilfehler, gezielte Wiederholung, keine doppelten Chats", async () => {
  const { db, store, org, request, id } = setup();
  let calls = 0;
  const mock = async (a: string, p: any, d: (s: string) => void) => {
    if (a === "models") return [{ id: "fixture", efforts: ["low", "high"] }];
    calls++;
    if (calls === 2) throw Error("Testfehler");
    d("Antwort " + calls);
    return { usage: { total_tokens: 12 } };
  };
  const runs = engine(db, store, org, mock, mock);
  await assert.rejects(
    runs.start(request, () => {}),
    /Testfehler/,
  );
  const first = runs.list()[0];
  assert.deepEqual(
    first.steps.map((s) => s.status),
    ["completed", "failed", "blocked"],
  );
  const resumed = engine(db, store, org, mock, mock);
  await resumed.start({ resume: first.id }, () => {});
  assert.equal(resumed.list().length, 1);
  assert.equal(store.state().chats.length, 3);
  assert.equal(store.history(id!).length, 2);
  assert.equal(calls, 4);
  assert.deepEqual(
    resumed.list()[0].steps.map((s) => s.attempts),
    [1, 2, 1],
  );
  await assert.rejects(resumed.start({ resume: first.id }, () => {}));
  db.close();
});
test("Checkpoint sichtbar, Doppelstart blockiert, Abbruch, 429 und Wiederanlauf", async () => {
  const { db, store, org, request, id } = setup();
  request.runtime = "GPT";
  const mock = async (
    a: string,
    p: any,
    d: (s: string) => void,
    signal: AbortSignal,
  ) => {
    if (a === "models") return [{ id: "fixture", efforts: [] }];
    d("Teil");
    await new Promise((_, reject) =>
      signal.addEventListener("abort", () => reject(Error("Stopp"))),
    );
  };
  const runs = engine(db, store, org, mock, mock);
  const job = runs.start(request, () => {});
  await new Promise((resolve) => setImmediate(resolve));
  const first = runs.list()[0];
  assert.equal(first.steps[0].output, "Teil");
  await assert.rejects(runs.start(request, () => {}));
  runs.stop(id!);
  await assert.rejects(job);
  assert.equal(runs.list()[0].status, "cancelled");
  const retry = engine(
    db,
    store,
    org,
    async () => {
      throw Object.assign(Error("Limit"), { status: 429 });
    },
    mock,
  );
  await assert.rejects(retry.start({ resume: first.id }, () => {}));
  assert.equal(retry.list()[0].status, "paused");
  assert.equal(store.get("limit"), "paused");
  assert.equal(store.history(id!).length, 1);
  db.close();
});
test("Budget stoppt Team vor Katalogabruf, ohne Teilchats", async () => {
  const { db, store, org, request } = setup();
  store.set("calls", "2");
  const fail = async () => assert.fail("unerwarteter Modellzugriff");
  const runs = engine(db, store, org, fail, fail);
  await assert.rejects(
    runs.start(request, () => {}),
    /budget/,
  );
  assert.equal(store.state().chats.length, 1);
  db.close();
});
import { observations, recommendation } from "../intelligence.ts";
test("CEO Plus: Fachrollen → Audit → CEO und Mindeststichprobe", async () => {
  const { db, store, org, request } = setup();
  const mock = async (a: string, p: any, d: (s: string) => void) => {
    if (a === "models") return [{ id: "fixture", efforts: ["low", "high"] }];
    d("Fachbericht");
    return {};
  };
  const runs = engine(db, store, org, mock, mock);
  await runs.start(
    { ...request, runtime: "CEO Plus", text: "Software Design Lernen" },
    () => {},
  );
  const steps = runs.list()[0].steps;
  assert.deepEqual(
    steps.map((s) => s.deps.length),
    [0, 0, 0, 3, 4],
  );
  assert.equal(observations(db).length, 5);
  const sample = { agent: "CEO", runtime: "GPT", rated: 2, positive: 2 };
  assert.equal(recommendation([sample], "CEO", "GPT"), undefined);
  assert.ok(
    recommendation([{ ...sample, rated: 4, positive: 3 }], "CEO", "GPT"),
  );
  db.close();
});
test("CEO Plus: nur explizite Anfrage an Crossref, DOI an Fachrolle", async (t) => {
  const { db, store, org, request } = setup();
  const fetcher = t.mock.method(globalThis, "fetch", async (url: URL) => {
    assert.equal(url.searchParams.get("query.bibliographic"), "solar energy");
    return Response.json({
      message: { items: [{ title: ["Example"], DOI: "10.1234/solar" }] },
    });
  });
  let found = false;
  const mock = async (a: string, p: any, d: (s: string) => void) => {
    if (a === "models") return [{ id: "fixture", efforts: ["low"] }];
    if (JSON.stringify(p.messages).includes("10.1234/solar")) found = true;
    d("Bericht");
    return {};
  };
  const runs = engine(db, store, org, mock, mock);
  await runs.start(
    {
      ...request,
      runtime: "CEO Plus",
      query: "solar energy",
      text: "Vertraulicher Auftrag",
    },
    () => {},
  );
  assert.equal(fetcher.mock.callCount(), 1);
  assert.ok(found);
  db.close();
});
test("CEO Plus: Architektur vor Prüfplan, begrenzter Chatkontext", async () => {
  const { db, store, org, id, request } = setup();
  store.add(id!, "user", "ALT" + "x".repeat(900) + "Zielgruppe", "Owner");
  store.add(id!, "assistant", "Vorentscheidung", "CEO");
  const inputs: string[] = [];
  const mock = async (a: string, p: any, d: (value: string) => void) => {
    if (a === "models") return [{ id: "fixture", efforts: ["low"] }];
    inputs.push(JSON.stringify(p.messages));
    d("Bericht " + inputs.length);
  };
  const runs = engine(db, store, org, mock, mock);
  await runs.start(
    { ...request, runtime: "CEO Plus", text: "Architektur und Testplan" },
    () => {},
  );
  const steps = runs.list()[0].steps;
  assert.deepEqual(steps[1].deps, ["Software Architect"]);
  assert.match(inputs[1], /Bericht 1/);
  assert.match(inputs[0], /Zielgruppe/);
  assert.match(inputs[0], /Vorentscheidung/);
  assert.doesNotMatch(inputs[0], /ALT/);
  assert.equal(inputs.length, 4);
  db.close();
});
test("CEO Plus: freie Teilaufträge, gesperrte Rollen vor Katalogabruf abweisen", async () => {
  const { db, store, org, request } = setup();
  const mock = async (a: string, p: any, d: (value: string) => void) => {
    if (a === "models") return [{ id: "fixture", efforts: ["low"] }];
    d("Bericht");
  };
  const runs = engine(db, store, org, mock, mock);
  const job = { ...request, runtime: "CEO Plus", text: "@Unbekannt: Auftrag" };
  await assert.rejects(
    runs.start(job, () => {}),
    /deaktiviert/,
  );
  assert.equal(runs.list().length, 0);
  await runs.start(
    {
      ...job,
      text: "@Software Architect: API definieren\n@Test Engineer: Fehlerfälle prüfen",
    },
    () => {},
  );
  const steps = runs.list()[0].steps;
  assert.equal(steps[0].task, "API definieren");
  assert.deepEqual(steps[1].deps, ["Software Architect"]);
  db.close();
});
import { automaticTeam, folders } from "../intelligence.ts";
test("Automatische Aufteilung, getrennte GPT- und Codex-Schritte mit Chats", async () => {
  const { db, store, org, request } = setup();
  assert.ok(org.state().agents.every((x) => x.instructions));
  const text = "Entwickle Software im Repo und verbessere das Design";
  assert.equal(automaticTeam(text), true);
  assert.equal(automaticTeam("Erkläre Software Design"), false);
  const calls: string[] = [];
  const mock =
    (name: string) => async (a: string, p: any, d: (s: string) => void) => {
      if (a === "models") return [{ id: "fixture", efforts: ["low"] }];
      calls.push(name);
      d("Teilbericht");
      return {};
    };
  const runs = engine(db, store, org, mock("GPT"), mock("Codex"));
  await runs.start({ ...request, text, runtime: "CEO Plus" }, () => {});
  const groups = folders({ ...store.state(), runs: runs.list(), handoffs: [] });
  assert.equal(groups.GPT.size, 3);
  assert.equal(groups.Codex.size, 1);
  assert.equal(calls.filter((n) => n === "Codex").length, 1);
  db.close();
});
