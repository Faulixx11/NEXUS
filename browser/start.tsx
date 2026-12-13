import Desk from "./Desk.tsx";
import Library from "../Library.tsx";
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import Studio from "../Studio.tsx";
import Tools from "../Tools.tsx";
import { graph } from "../intelligence.ts";
import "../style.css";
function Web() {
  const [page, P] = useState(3),
    [doc, setDoc] = useState({ text: "", version: 0 }),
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

      <div className="row">
        {["Aufträge", "Studio", "Dokumente & Daten", "Teamplan"].map(
          (n, index) => {
            const i = (index + 3) % 4;
            return (
              <button
                key={i}
                className={page === i ? "primary" : ""}
                onClick={() => P(i)}
              >
                {n}
              </button>
            );
          },
        )}
      </div>
      <div hidden={page !== 3}>
        <Desk
          edit={(text) => {
            if (
              document
                .querySelector<HTMLTextAreaElement>(
                  '[aria-label="Dokumentinhalt"]',
                )
                ?.value.trim() &&
              !confirm("Aktuellen Dokumententwurf ersetzen?")
            )
              return;
            setDoc({ text, version: doc.version + 1 });
            P(1);
          }}
        />
      </div>
      <Library />
      <div hidden={page !== 0}>
        <Studio />
      </div>
      <div hidden={page !== 1}>
        <Tools key={doc.version} initial={doc.text} />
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
