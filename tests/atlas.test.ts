import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { atlas } from "../atlas.ts";
test("Atlas: Suchbegriffe, Einträge, Herkunft und lokale Speicherung", async (t) => {
  const db = new DatabaseSync(":memory:");
  const api = atlas(db);
  const calls = t.mock.method(
    globalThis,
    "fetch",
    async (url: URL, options: RequestInit) => {
      assert.equal(options.redirect, "error");
      if (url.hostname === "de.wikipedia.org") {
        assert.ok(url.searchParams.get("srsearch"));
        return Response.json({
          query: {
            search: [
              { pageid: 123, title: "Schlaf", snippet: "<b>Eine</b> Quelle" },
            ],
          },
        });
      }
      assert.equal(url.hostname, "api.crossref.org");
      assert.ok(url.searchParams.get("query.bibliographic"));
      return Response.json({
        message: {
          items: [
            {
              title: ["Schlaf"],
              DOI: "10.1234/so#1",
              abstract: "<jats:p>Test</jats:p>",
            },
            { title: ["Unzulässig"], DOI: "https://invalid.invalid/" },
          ],
        },
      });
    },
  );
  const id = await api.run({ text: "Schlaf\nGedächtnis\nSchlaf" });
  assert.equal(calls.mock.callCount(), 4);
  const [r] = atlas(db).list();
  assert.equal(r.sources.length, 4);
  assert.equal(r.sources[0].hits[0].excerpt, "Eine Quelle");
  assert.equal(r.sources[2].hits.length, 1);
  assert.equal(r.sources[2].hits[0].url, "https://doi.org/10.1234/so%231");
  assert.equal(r.sources[2].hits[0].excerpt, "Test");
  await api.run({ remove: id });
  assert.equal(api.list().length, 0);
  db.close();
});
test("Atlas: ungültige Suchtexte lokal stoppen, Limit isolieren", async (t) => {
  const db = new DatabaseSync(":memory:");
  const api = atlas(db);
  const calls = t.mock.method(globalThis, "fetch", async (url: URL) =>
    url.hostname === "api.crossref.org"
      ? new Response("", { status: 429 })
      : Response.json({ query: { search: [] } }),
  );
  for (const text of [
    "ab",
    "eins\nzwei\ndrei\nvier",
    "x".repeat(221),
    "Bearer aaaaaaaaaaaaaaaaaaaa",
  ])
    await assert.rejects(api.run({ text }));
  assert.equal(calls.mock.callCount(), 0);
  const task = api.run({ text: "eins\nzwei\ndrei" });
  await assert.rejects(api.run({ text: "erneut" }));
  await task;
  assert.equal(calls.mock.callCount(), 4);
  const [r] = api.list();
  assert.equal(r.sources[0].error, undefined);
  assert.equal(r.sources[3].error, "HTTP 429");
  assert.match(r.sources[4].error!, /ausgelassen/);
  db.close();
});
test("Atlas: ausführlicher Abgleich verknüpft nur echte DOI, speichert Version und teilt den Abruf", async (t) => {
  const db = new DatabaseSync(":memory:");
  const api = atlas(db);
  const calls = t.mock.method(globalThis, "fetch", async (url: URL) => {
    if (url.hostname === "api.crossref.org")
      return Response.json({
        message: {
          items: [
            { title: ["Schlaf und Gedächtnis"], DOI: "10.1234/Test" },
            { title: ["Beobachtung"], DOI: "10.1111/Zwei" },
          ],
        },
      });
    if (url.searchParams.get("pageids")) {
      assert.equal(url.searchParams.get("pageids"), "77");
      return Response.json({
        query: {
          pages: [
            {
              pageid: 77,
              lastrevid: 99,
              extract:
                "Schlaf und Gedächtnis sind hier Gegenstand eines Tests.",
              extlinks: [
                { url: "https://doi.org/10.1234/test" },
                { url: "https://invalid.invalid/10.1111/Zwei" },
              ],
            },
          ],
        },
      });
    }
    return Response.json({
      query: { search: [{ title: "Schlaf", pageid: 77 }] },
    });
  });
  await api.run({ text: "Schlaf\nGedächtnis", deep: true });
  assert.equal(calls.mock.callCount(), 5);
  const evidence = api.list()[0].sources[0].hits[0].evidence!;
  assert.match(evidence.revision, /oldid=99$/);
  assert.equal(evidence.passages.length, 1);
  assert.deepEqual(evidence.matchingDOIs, ["https://doi.org/10.1234/Test"]);
  assert.deepEqual(evidence.overlappingTerms, ["schlaf", "gedächtnis"]);
  db.close();
});
test("Atlas: Fehler beim Volltextabruf bewahrt Treffer und stoppt Folgeabrufe", async (t) => {
  const db = new DatabaseSync(":memory:");
  const api = atlas(db);
  const calls = t.mock.method(globalThis, "fetch", async (url: URL) => {
    if (url.hostname === "api.crossref.org")
      return Response.json({ message: { items: [] } });
    if (url.searchParams.has("pageids"))
      return new Response("", { status: 429 });
    return Response.json({
      query: { search: [{ title: "Artikel", pageid: 77, snippet: "Text" }] },
    });
  });
  await api.run({ text: "Erste\nZweite", deep: true });
  assert.equal(calls.mock.callCount(), 5);
  const hit = api.list()[0].sources[0].hits[0];
  assert.equal(hit.excerpt, "Text");
  assert.match(hit.evidenceError!, /429/);
  db.close();
});
