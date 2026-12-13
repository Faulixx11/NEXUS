import Library from "../Library.tsx";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import Studio from "../Studio.tsx";
import Tools from "../Tools.tsx";
import { graph } from "../intelligence.ts";
import "../style.css";
function Web() {
  const [page, P] = useState(0),
    [text, T] = useState("");
  return (
    <main>
      <div className="row">
        <strong style={{ letterSpacing: 4, color: "var(--accent)" }}>
          ◈ NEXUS
        </strong>
        <small>Browser · 0.7</small>
        <a href="../index.html">Windows & Anmeldung ↗</a>
      </div>
      <h1>Arbeitsbereich</h1>
      <Library />
      <div className="row">
        {["Studio", "Dokumente & Daten", "Teamplan"].map((n, i) => (
          <button
            key={i}
            className={page === i ? "primary" : ""}
            onClick={() => P(i)}
          >
            {n}
          </button>
        ))}
      </div>
      <p>
        Verarbeitung in diesem Tab. Vor dem Schließen exportieren. Für GPT,
        Codex und gespeicherte Projekte die lokale App starten.
      </p>
      <div hidden={page !== 0}>
        <Studio />
      </div>
      <div hidden={page !== 1}>
        <Tools />
      </div>
      <div hidden={page !== 2} className="panel">
        <h2>Arbeit aufteilen</h2>
        <p>
          Lokaler Regelplan ohne Modellaufrufe. Die Schritte werden hier nicht
          ausgeführt.
        </p>
        <textarea
          aria-label="Auftrag"
          maxLength={4000}
          style={{ width: "100%", minHeight: 130 }}
          placeholder="Entwickle eine Lern-App und prüfe Design und Software …"
          value={text}
          onChange={(e) => T(e.target.value)}
        />
        {text.trim() &&
          graph(text).map(([role, goal, ...deps]) => (
            <section key={role}>
              <h3>{role}</h3>
              <small>
                {deps.length ? "Nach " + deps.join(", ") : "Unabhängig"}
              </small>
              <p>{goal}</p>
              <button
                onClick={() =>
                  navigator.clipboard.writeText([text, role, goal].join("\n"))
                }
              >
                Teilauftrag kopieren
              </button>
            </section>
          ))}
      </div>
    </main>
  );
}
createRoot(document.getElementById("root")!).render(<Web />);
