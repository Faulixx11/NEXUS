import { record } from "./artifacts.ts";
import { useState } from "react";
export default function RunPanel({ runs, open, stop, resume, disabled }: any) {
  const [filter, set] = useState(false);
  return (
    <>
      <div className="section">
        <h2>KI-Aufträge · {runs.length}</h2>
        <button onClick={() => set(!filter)}>
          {filter ? "Alle anzeigen" : "Nur offene"}
        </button>
      </div>
      {!runs.length && (
        <p>
          Gesendete GPT-, Codex- und CEO-Aufträge erscheinen hier mit ihren
          Ergebnissen.
        </p>
      )}
      {runs
        .filter((r: any) => !filter || r.status !== "completed")
        .map((r: any) => (
          <section className="panel" key={r.id}>
            <small>
              {new Date(r.created).toLocaleString("de")} ·{" "}
              {r.project || "Ohne Projekt"} · {r.request.runtime}
            </small>
            <h2>{r.text.slice(0, 120)}</h2>
            <div className="row">
              <strong>{r.status}</strong>
              {
                r.steps.filter((s: any) => s.status === "completed").length
              } / {r.steps.length} Schritte abgeschlossen
              <button onClick={() => open(r.chat)}>Chat öffnen</button>
              {r.status === "running" ? (
                <button onClick={() => stop(r.chat)}>Stoppen</button>
              ) : (
                r.status !== "completed" && (
                  <button disabled={disabled} onClick={() => resume(r)}>
                    Offene Schritte fortsetzen
                  </button>
                )
              )}
            </div>
            {r.error && <p role="alert">{r.error}</p>}
            {r.steps.map((s: any) => (
              <details key={s.chat}>
                <summary>
                  {s.agent || "Chat"} · {s.status} ·{" "}
                  {s.model || "Modell ausstehend"} {s.effort}
                </summary>
                <p>{s.task}</p>
                {s.deps.length > 0 && (
                  <small>Benötigt {s.deps.join(" + ")}</small>
                )}
                <small>
                  {s.reason} · {s.attempts} Versuche · {s.ms ?? "–"} ms ·{" "}
                  {s.tokens ?? "–"} Tokens
                </small>
                {s.history && (
                  <small>
                    Bisheriger Chat · {s.history.selected} Zeichen ausgewählt ·{" "}
                    {s.history.omitted} ausgelassen · Budget {s.history.budget}
                    {s.history.excerpts > 0 &&
                      " · Gekürzte Nachrichten: " + s.history.excerpts}
                  </small>
                )}
                {s.references && <pre>{s.references}</pre>}
                <pre>{s.output || s.error || "Noch kein Ergebnis"}</pre>
                <button onClick={() => open(s.chat)}>Teilchat öffnen</button>
              </details>
            ))}
            <button
              onClick={() => {
                const file = new Blob([JSON.stringify(r, null, 2)]);
                const a = document.createElement("a");
                a.href = URL.createObjectURL(file);
                a.download = "Bericht-" + r.id + ".json";
                void record(file, a.download);
                a.click();
                setTimeout(() => URL.revokeObjectURL(a.href), 1000);
              }}
            >
              Bericht exportieren
            </button>
          </section>
        ))}
    </>
  );
}
