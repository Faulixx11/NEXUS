import { pairedResult, proposal } from "./trials.ts";
import { useState } from "react";
export default function Lab({ data, act, models }: any) {
  const [agent, select] = useState("CEO");
  const [kind, pick] = useState("");
  const evidence = data.observations.filter(
    (x: any) => !kind || x.taskClass === kind,
  );
  const rule = data.rules[agent] || {};
  const options = models.map((m: any) => (
    <option key={m.id} value={m.id}>
      {m.name}
    </option>
  ));
  return (
    <>
      <h2>Modelle je Teamrolle</h2>
      <p>
        Eine manuelle Auswahl im Chat hat Vorrang. Für automatische Auswahl die
        Vorgaben leer lassen.
      </p>
      <form
        className="panel row"
        key={agent + data.versions[0].id}
        onSubmit={async (e) => {
          e.preventDefault();
          await act("policy", {
            agent,
            ...Object.fromEntries(new FormData(e.currentTarget)),
          });
        }}
      >
        <select value={agent} onChange={(e) => select(e.target.value)}>
          {data.agents.map((a: any) => (
            <option key={a.name}>{a.name}</option>
          ))}
        </select>
        <select name="runtime" defaultValue={rule.runtime}>
          <option value="">Automatisch</option>
          <option>GPT</option>
          <option>Codex</option>
        </select>
        <select name="model" defaultValue={rule.model}>
          <option value="">Modell automatisch</option>
          {options}
        </select>
        <select name="effort" defaultValue={rule.effort}>
          <option value="">Stufe automatisch</option>
          {Array.from(
            new Set<string>(models.flatMap((m: any) => m.efforts)),
          ).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <button className="primary" disabled={data.busy}>
          Speichern
        </button>
      </form>
      <details className="panel">
        <summary>Regelverlauf · Version {data.versions[0].id}</summary>
        <p>
          Rollenmodelle, Feedback-Routing und automatische Textprüfung. Die
          letzten 50 Änderungen.
        </p>
        {data.versions.map((v: any, i: number) => (
          <div className="row" key={v.id}>
            #{v.id} · {new Date(v.created).toLocaleString()} · {v.reason}
            {i > 0 && (
              <button
                disabled={data.busy}
                onClick={() => {
                  if (
                    confirm(
                      "Alle drei Regelbereiche auf Version " +
                        v.id +
                        " zurücksetzen?",
                    )
                  )
                    act("policy", { key: "restore", version: v.id });
                }}
              >
                Wiederherstellen
              </button>
            )}
          </div>
        ))}
      </details>
      <h2>Modelllabor</h2>
      <p>
        Vergleiche zwei GPT-Modelle mit demselben Text in separaten Chats.
        Bewerte die Antworten in Conversations. Einzelne Bewertungen erlauben
        keine verlässliche Rangfolge.
      </p>
      <form
        className="panel"
        onSubmit={async (e) => {
          e.preventDefault();
          const p = Object.fromEntries(new FormData(e.currentTarget));
          if (confirm("Zwei GPT-Anfragen starten?")) {
            await act("experiment", p);
            alert("Vergleich gestartet. Ergebnisse unter Mission Control.");
          }
        }}
      >
        <input
          name="expected"
          placeholder="Optionaler exakter Solltext (nur lokal)"
          maxLength={500}
        />
        <textarea
          name="text"
          required
          placeholder="Testaufgabe und Prüfkriterien"
        />
        <div className="row">
          <select name="first" required>
            {options}
          </select>
          <select name="second" required>
            {options}
          </select>
          <button disabled={!models.length || data.busy}>
            Vergleich starten
          </button>
        </div>
      </form>
      <button
        onClick={() =>
          act("policy", { key: "adaptive", value: !data.adaptive })
        }
      >
        Feedback für automatische Auswahl · {data.adaptive ? "An" : "Aus"}
      </button>
      <p>
        Ab drei Bewertungen mit mindestens 75 % hilfreichen Antworten je
        Aufgabenklasse, Rolle und Runtime kann CEO Plus verwandte Fachrollen
        bevorzugen. Für die Modellwahl gilt die Schwelle pro Modell und
        Denkstufe. Manuelle Rollen mit @Name: Auftrag und Modellvorgaben haben
        Vorrang. Alte Läufe ohne Aufgabenklasse bleiben außen vor.
      </p>
      <details className="panel">
        <summary>Gepaarte Vergleiche · {data.trials.length}</summary>
        <p>
          Nur mit vorab definiertem Solltext. Exakte Gleichheit ohne
          Rand-Leerzeichen, erster Lauf je Chat. Unvollständige Paare bleiben
          außen vor. Zweiseitiger exakter McNemar-Test, explorativ. Kleine oder
          abhängige Stichproben und mehrere Vergleiche erlauben keine allgemeine
          Rangfolge.
        </p>
        {pairedResult(data.trials).map((g) => (
          <p key={g.key}>
            {g.key} · n={g.n} · nur A richtig {g.a} · nur B richtig {g.b} ·
            beide richtig {g.both} · p={g.p?.toPrecision(3) ?? "–"}
            <br />{proposal(g)}
          </p>
        ))}
        {data.trials.map((t: any) => (
          <p key={t.batch}>
            {t.batch} ·{" "}
            {[t.a, t.b]
              .map((x) =>
                [
                  x.model,
                  x.pass == null ? x.status : x.pass ? "Treffer" : "Abweichung",
                  String(x.tokens ?? "–") + " Tokens",
                  String(x.ms ?? "–") + " ms",
                ].join(" "),
              )
              .join(" / ")}
          </p>
        ))}
      </details>
      <h2>Kompetenz nach Aufgabe</h2>
      <p>
        Nur abgeschlossene Antworten. Bewertungen sind subjektiv. Unterschiede
        bei Aufträgen, Kontext und kleinen Stichproben begrenzen den Vergleich.
      </p>
      <select
        aria-label="Aufgabenklasse"
        value={kind}
        onChange={(e) => pick(e.target.value)}
      >
        <option value="">Alle Aufgabenklassen</option>
        {Array.from(
          new Set<string>(data.observations.map((x: any) => x.taskClass)),
        ).map((k) => (
          <option key={k}>{k}</option>
        ))}
      </select>
      {!evidence.length && (
        <p>Noch keine abgeschlossenen Antworten für diese Auswahl.</p>
      )}
      {evidence.map((x: any, i: number) => (
        <div className="line row" key={i}>
          <strong>{x.taskClass}</strong>
          {x.agent || "Chat"} · {x.runtime} · {x.model} ·{" "}
          {x.effort || "Standard"}
          <small>
            {x.n} Antworten · {x.positive}/{x.rated} hilfreich · Ø {x.ms} ms ·{" "}
            {x.tokens ?? "–"} gemeldete Tokens
          </small>
          <small>
            {x.rated < 3
              ? "Weitere Antworten bewerten."
              : x.positive / x.rated < 0.75
                ? "Fehlbewertungen prüfen und dieselbe Aufgabe mit einer zweiten Konfiguration vergleichen."
                : "Positives Signal. Vor einer festen Regel mit neuen Aufgaben gegenprüfen."}
          </small>
        </div>
      ))}
    </>
  );
}
