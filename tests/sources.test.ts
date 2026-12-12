import test from "node:test";
import assert from "node:assert/strict";
import { research } from "../sources.ts";

test("Crossref queries are constrained to a fixed endpoint with bounded metadata", async (t) => {
  const stub = t.mock.method(globalThis, "fetch", async (url: URL) => {
    assert.equal(url.origin, "https://api.crossref.org");
    assert.equal(url.searchParams.get("query.bibliographic"), "solar energy");
    return Response.json({
      message: {
        items: [
          {
            title: ["Solar cells"],
            DOI: "10.1234/solar",
            published: { "date-parts": [[2025]] },
          },
          { title: ["Invalid"], DOI: "https://bad.example" },
        ],
      },
    });
  });
  await assert.rejects(research("x"));
  assert.equal(stub.mock.callCount(), 0);
  const text = await research("solar energy");
  assert.match(text, /Solar cells/);
  assert.match(text, /2025/);
  assert.match(text, /https:\/\/doi.org\/10.1234\/solar/);
  assert.doesNotMatch(text, /Invalid/);
});
