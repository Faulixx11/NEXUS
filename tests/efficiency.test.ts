import test from "node:test";
import assert from "node:assert/strict";
import { calculate, findPrevious } from "../efficiency.ts";
test("Lokale Rechnung erkennt nur einfache Ausdrücke", () => {
  assert.equal(calculate("1,2 × 3"), "3,6");
  assert.match(calculate("1/0")!, /null/);
  assert.equal(calculate("1+2;3"), undefined);
});
test("Nur positiv bewertete Antworten im selben Projekt und Profil vorschlagen", () => {
  const text = "Was ist der Plan?";
  const c = {
    id: "X",
    project: "P",
    agent: "CEO",
    messages: [
      { role: "user", content: text },
      { role: "assistant", rating: 1 },
    ],
  };
  assert.equal(findPrevious([c], text, "P", "CEO"), "X");
  assert.equal(findPrevious([c], text, "Q", "CEO"), undefined);
  assert.equal(findPrevious([c], text, "P", ""), undefined);
  c.messages[1].rating = -1;
  assert.equal(findPrevious([c], text, "P", "CEO"), undefined);
});
