import type { DatabaseSync } from "node:sqlite";
export function trials(db: DatabaseSync) {
  db.exec(
    `CREATE TABLE IF NOT EXISTS trials(batch TEXT PRIMARY KEY, a TEXT REFERENCES chats(id) ON DELETE CASCADE,b TEXT REFERENCES chats(id) ON DELETE CASCADE,expected TEXT NOT NULL)`,
  );
  return {
    add(batch: string, a: string, b: string, expected: string) {
      db.prepare("INSERT INTO trials VALUES(?,?,?,?)").run(
        batch,
        a,
        b,
        expected,
      );
    },
    list() {
      const paired = new Map<string, any>();
      const runs = db
        .prepare(
          "SELECT chat,data FROM executions WHERE chat IN (SELECT a FROM trials UNION SELECT b FROM trials) ORDER BY rowid",
        )
        .all();
      for (const row of runs)
        if (!paired.has(String(row.chat)))
          paired.set(String(row.chat), JSON.parse(String(row.data)));
      return db
        .prepare("SELECT * FROM trials ORDER BY rowid DESC")
        .all()
        .map((row) => {
          function read(id: string) {
            const r = paired.get(id),
              s = r?.steps[0];
            return {
              id,
              status: r?.status ?? "ausstehend",
              model: s?.model,
              effort: s?.effort,
              pass:
                r?.status === "completed"
                  ? s.output.trim() === row.expected
                  : null,
              ms: s?.ms,
              tokens: s?.tokens,
            };
          }
          return {
            batch: row.batch,
            a: read(String(row.a)),
            b: read(String(row.b)),
          };
        });
    },
  };
}
export function pairedResult(rows: any[]) {
  const groups = new Map<
    string,
    { n: number; a: number; b: number; both: number }
  >();
  for (const { a, b } of rows) {
    if (a.pass == null || b.pass == null) continue;
    const key = [a, b]
      .map((x) => x.model + " / " + (x.effort || "Standard"))
      .join(" gegen ");
    const g = groups.get(key) ?? { n: 0, a: 0, b: 0, both: 0 };
    g.n++;
    if (a.pass && b.pass) g.both++;
    else if (a.pass) g.a++;
    else if (b.pass) g.b++;
    groups.set(key, g);
  }
  return [...groups].map(([key, g]) => {
    const n = g.a + g.b;
    let mass = 2 ** -n,
      sum = mass;
    for (let k = 1; k <= Math.min(g.a, g.b); k++) {
      mass *= (n - k + 1) / k;
      sum += mass;
    }
    return { key, ...g, p: n > 1000 ? null : Math.min(1, 2 * sum) };
  });
}

export function proposal(g: ReturnType<typeof pairedResult>[number]) {
  const delta = (100 * (g.b - g.a)) / g.n;
  const effect =
    "Trefferquote B gegenüber A: " +
    delta.toLocaleString("de-DE", {
      maximumFractionDigits: 1,
      signDisplay: "always",
    }) +
    " Prozentpunkte. ";
  if (g.n < 20 || g.p === null || g.p >= 0.05 || g.a === g.b)
    return (
      effect + "Regel beibehalten. Weitere unabhängige Testaufgaben sammeln."
    );
  return (
    effect +
    "Vorschlag: Variante " +
    (delta > 0 ? "B" : "A") +
    " mit neuen Aufgaben erneut gegen die Alternative prüfen. Laufzeit und Verbrauch vor einer manuellen Freigabe vergleichen. Keine automatische Änderung."
  );
}
