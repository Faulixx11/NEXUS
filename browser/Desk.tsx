import React, { useState } from "react";
import { graph } from "../intelligence.ts";
type Job = {
  id: string;
  text: string;
  steps: string[][];
  answers: Record<string, string>;
};
const key = "nexus.work.v1";
function load(): Job[] {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}
export default function Desk({ edit }: { edit: (s: string) => void }) {
  const [jobs, J] = useState<Job[]>(load),
    [id, I] = useState(jobs[0]?.id || ""),
    [draft, D] = useState(""),
    [notice, N] = useState(""),
    [error, E] = useState("");
  const job = jobs.find((x) => x.id === id);
  function save(next: Job[]) {
    J(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
      E("");
    } catch {
      E("Speichern fehlgeschlagen. Ergebnisse vor dem Schließen kopieren.");
    }
  }
  function create() {
    const text = draft.trim();
    if (!text) return;
    const j = {
      id: crypto.randomUUID(),
      text,
      steps: graph(text),
      answers: {},
    };
    save([j, ...jobs]);
    I(j.id);
    D("");
    N("");
  }
  return (
    <>
      <h1 style={{ marginTop: 30 }}>Woran möchtest du arbeiten?</h1>
      <section className="panel">
        <textarea
          aria-label="Neuer Auftrag"
          style={{ width: "100%", minHeight: 108 }}
          maxLength={4000}
          placeholder="Beschreibe dein Ziel, z. B. eine Lern-App entwickeln und das Design prüfen …"
          value={draft}
          onChange={(e) => D(e.target.value)}
          onKeyDown={(e) => {
            if (e.ctrlKey && e.key === "Enter") create();
          }}
        />
        <div className="row">
          <button disabled={!draft.trim()} className="primary" onClick={create}>
            Auftrag planen →
          </button>
          <button disabled={!draft.trim()} onClick={() => edit(draft)}>
            Als Dokument bearbeiten
          </button>
          <a href="https://chatgpt.com/" target="_blank" rel="noreferrer">
            ChatGPT öffnen ↗
          </a>
        </div>
        <p>
          Der Browser erstellt einen regelbasierten Plan. Aufträge und
          Ergebnisse bleiben in diesem Browserprofil. Keine automatische
          KI-Ausführung.
        </p>
      </section>
      <div className="panel">
        <div className="row">
          <strong>GPT, Codex und Agenten</strong>
          <a target="_blank" rel="noreferrer" href="http://127.0.0.1:4317/">
            Lokales NEXUS öffnen ↗
          </a>
          <a href="../index.html">Einrichten & anmelden ↗</a>
        </div>
        <p>
          Starte zuerst NEXUS auf deinem Windows-PC. Öffne den lokalen Link im
          Browser desselben PCs. Browseraufträge kannst du per Kopie übergeben.
        </p>
      </div>
      {error && <p role="alert">{error}</p>}
      {jobs.length > 0 && (
        <div className="row">
          <label>
            Meine Aufträge{" "}
            <select
              style={{ maxWidth: "min(70vw,460px)" }}
              value={id}
              onChange={(e) => {
                I(e.target.value);
                N("");
              }}
            >
              {jobs.map((j) => (
                <option key={j.id} value={j.id}>
                  {j.text.slice(0, 55)}
                </option>
              ))}
            </select>
          </label>
          <button
            onClick={() => {
              if (confirm("Auftrag mit Ergebnissen löschen?")) {
                const rest = jobs.filter((j) => j.id !== id);
                save(rest);
                I(rest[0]?.id || "");
                N("");
              }
            }}
          >
            Löschen
          </button>
        </div>
      )}
      {job && (
        <section style={{ overflowWrap: "anywhere" }}>
          <h2>{job.text}</h2>
          <p>
            {job.steps.filter(([r]) => job.answers[r]?.trim()).length} von{" "}
            {job.steps.length} Ergebnissen eingetragen · {notice}
          </p>
          {job.steps.map(([r, g, ...deps]) => {
            const waiting = deps.filter((d) => !job.answers[d]?.trim());
            const prompt = [
              job.text,
              r,
              g,
              ...deps.map((d) => d + " — " + job.answers[d]),
            ].join("\n");
            return (
              <section className="panel" key={r}>
                <strong>{r}</strong>
                <p>{g}</p>
                {waiting.length > 0 ? (
                  <p>Wartet auf {waiting.join(", ")}</p>
                ) : (
                  <>
                    <button
                      onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(prompt);
                          N("Kopiert · " + r);
                        } catch {
                          window.prompt("Zum Kopieren markieren", prompt);
                        }
                      }}
                    >
                      Teilauftrag kopieren
                    </button>
                    <textarea
                      style={{ width: "100%", minHeight: 76, marginTop: 12 }}
                      aria-label={"Ergebnis " + r}
                      value={job.answers[r] || ""}
                      placeholder="Ergebnis hier eintragen oder aus ChatGPT einfügen …"
                      onChange={(e) =>
                        save(
                          jobs.map((j) =>
                            j.id === id
                              ? {
                                  ...j,
                                  answers: {
                                    ...j.answers,
                                    [r]: e.target.value,
                                  },
                                }
                              : j,
                          ),
                        )
                      }
                    />
                  </>
                )}
              </section>
            );
          })}
          <button
            className="primary"
            onClick={() =>
              edit(
                [
                  job.text,
                  ...job.steps.map(
                    ([r, g]) =>
                      r + "\n" + g + "\n" + (job.answers[r] || "Offen"),
                  ),
                ].join("\n\n"),
              )
            }
          >
            Bericht als Dokument öffnen
          </button>
        </section>
      )}
    </>
  );
}
