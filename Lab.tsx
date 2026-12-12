import { useState } from "react";
export default function Lab({ data, act, models }: any) {
  const [agent, select] = useState("CEO");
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
        Ab drei Bewertungen und mindestens 75 % positiven Stimmen pro Rolle,
        Modell, Runtime und Stufe. Die Regel ist jederzeit abschaltbar.
      </p>
      {data.observations.map((x: any, i: number) => (
        <div className="line" key={i}>
          {x.agent || "Chat"} · {x.runtime} · {x.model} ·{" "}
          {x.effort || "Standard"}
          <small>
            {x.n} Antworten · {x.positive}/{x.rated} hilfreich · Ø {x.ms} ms ·{" "}
            {x.tokens ?? "–"} Tokens
          </small>
        </div>
      ))}
    </>
  );
}
