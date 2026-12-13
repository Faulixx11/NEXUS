import React, { useState } from "react";
import { Download, Search, Trash2 } from "lucide-react";
import type { atlas } from "./atlas.ts";
type Reports = ReturnType<ReturnType<typeof atlas>["list"]>;
type Props = {
  data: { atlas?: Reports; demo?: boolean };
  act: (action: string, p: any) => Promise<any>;
};

function download(report: Reports[number]) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(report, null, 2)], { type: "application/json" }),
  );
  a.download = "Recherche-" + report.id + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export default function Atlas({ data, act }: Props) {
  const [text, set] = useState(""),
    [busy, lock] = useState(false),
    [error, notify] = useState("");
  const reports = data.atlas ?? [];
  async function request(p: { text: string } | { remove: string }) {
    if (busy) return;
    lock(true);
    notify("");
    try {
      await act("atlas", p);
    } catch (e) {
      notify(e instanceof Error ? e.message : "Recherche fehlgeschlagen");
    } finally {
      lock(false);
    }
  }
  return (
    <>
      <h2>Quellen vergleichen</h2>
      <p>
        Pro Zeile eine Teilfrage oder einen Suchbegriff eingeben. Nur diese
        Zeilen gehen an Wikipedia (DE) und Crossref. Keine vertraulichen Angaben
        einfügen.
      </p>
      <div className="composer">
        <textarea
          rows={3}
          disabled={busy || data.demo}
          maxLength={700}
          aria-label="Teilfragen"
          placeholder={"Schlaf und Gedächtnis\nSchlafdauer und Lernleistung"}
          value={text}
          onChange={(e) => set(e.target.value)}
        />
        <div className="row" style={{ justifyContent: "space-between" }}>
          <small>1–3 Zeilen · je 3–220 Zeichen · maximal sechs Abrufe</small>
          <button
            className="primary"
            disabled={busy || !!data.demo || !text.trim()}
            onClick={() => request({ text })}
          >
            <Search /> {busy ? "Wird verarbeitet …" : "An beide Dienste senden"}
          </button>
        </div>
      </div>
      {data.demo && <p>Externe Recherche ist in der Demo deaktiviert.</p>}
      {error && <p role="alert">{error}</p>}
      <p>
        Jeweils bis zu drei Treffer. Suchauszüge und bibliografische Angaben
        sind ungeprüft. Volltexte und wissenschaftliche Qualität werden nicht
        bewertet.
      </p>
      {reports.map((r, index) => {
        const hits = r.sources.flatMap((s) => s.hits);
        const links = new Set(hits.map((h) => h.url));
        const errors = r.sources.filter((s) => s.error).length;
        return (
          <details className="panel" key={r.id} open={index === 0}>
            <summary>
              {r.questions[0]} · {new Date(r.created).toLocaleString("de-DE")}
            </summary>
            <div className="row" style={{ marginTop: 16 }}>
              <small>
                {links.size} Quellen · {hits.length - links.size}{" "}
                Mehrfachtreffer · {errors} Abrufe ohne Ergebnis wegen Fehler
              </small>
              <button onClick={() => download(r)}>
                <Download /> JSON
              </button>
              <button
                disabled={busy}
                onClick={() => {
                  if (confirm("Lokalen Recherchebericht löschen?"))
                    request({ remove: r.id });
                }}
              >
                <Trash2 /> Löschen
              </button>
            </div>
            {r.questions.map((q) => (
              <section key={q}>
                <h2>{q}</h2>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(auto-fit,minmax(min(100%,290px),1fr))",
                    gap: 20,
                  }}
                >
                  {r.sources
                    .filter((s) => s.query === q)
                    .map((s) => (
                      <div key={s.provider}>
                        <h6>{s.provider}</h6>
                        {s.error ? (
                          <p role="alert">{s.error}</p>
                        ) : !s.hits.length ? (
                          <p>Keine Treffer</p>
                        ) : (
                          s.hits.map((h) => (
                            <div
                              key={h.url}
                              style={{
                                paddingBlock: 14,
                                borderBottom: "1px solid var(--line)",
                              }}
                            >
                              <a
                                href={h.url}
                                target="_blank"
                                rel="noopener noreferrer"
                              >
                                {h.title} ↗
                              </a>
                              <small>{h.attribution}</small>
                              {h.excerpt && <p>{h.excerpt}</p>}
                            </div>
                          ))
                        )}
                      </div>
                    ))}
                </div>
              </section>
            ))}
          </details>
        );
      })}
    </>
  );
}
