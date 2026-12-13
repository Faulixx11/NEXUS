import { blocks, type Block } from "./workflow.ts";
import { useState } from "react";
export default function FlowPanel({ data, act }: any) {
  const [steps, set] = useState<Block[]>(["quality"]);
  return (
    <section className="panel">
      <h2>Flow · Qualitätsbericht</h2>
      <p>
        Schritte in Reihenfolge auswählen. Bedingung nach der Analyse, Postfach
        zuletzt. Ohne Modell, nur bei laufendem Server. Verpasste Termine werden
        einmal zusammengefasst.
      </p>
      <div className="row">
        {(Object.keys(blocks) as Block[]).map((k) => (
          <button
            key={k}
            disabled={steps.includes(k)}
            onClick={() => set([...steps, k])}
          >
            + {blocks[k]}
          </button>
        ))}
      </div>
      <ol>
        {steps.map((k, i) => (
          <li key={k}>
            {blocks[k]}{" "}
            <button
              disabled={!i}
              onClick={() => {
                const s = [...steps];
                [s[i - 1], s[i]] = [s[i], s[i - 1]];
                set(s);
              }}
            >
              ↑
            </button>
            <button onClick={() => set(steps.filter((x) => x !== k))}>
              Entfernen
            </button>
          </li>
        ))}
      </ol>
      <form
        className="row"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          await act("flow", {
            action: "add",
            steps,
            title: f.get("title"),
            due: new Date(String(f.get("due"))).getTime(),
            period: Number(f.get("period")),
          });
        }}
      >
        <input required name="title" placeholder="Name" maxLength={80} />
        <input required name="due" type="datetime-local" />
        <select name="period">
          <option value="0">Einmal</option>
          <option value="86400000">Alle 24 Stunden</option>
          <option value="604800000">Alle 7 Tage</option>
        </select>
        <button>Plan aktivieren</button>
      </form>
      {data.flows.map((f: any) => (
        <section key={f.id}>
          <h3>{f.title}</h3>
          <small>
            {JSON.parse(f.steps)
              .map((k: Block) => blocks[k])
              .join(" → ")}
          </small>
          {!!f.enabled && (
            <button
              onClick={() => act("flow", { action: "execute", id: f.id })}
            >
              Termin auf jetzt vorziehen
            </button>
          )}
          <p>
            {f.enabled
              ? "Geplant " + new Date(f.due).toLocaleString()
              : f.last && !f.period
                ? "Erledigt"
                : "Pausiert"}
          </p>
          {f.last && (
            <p>
              {new Date(f.last).toLocaleString()} · {f.report}
            </p>
          )}
          {(!f.last || !!f.period) && (
            <button
              onClick={() =>
                act("flow", {
                  action: f.enabled ? "pause" : "resume",
                  id: f.id,
                })
              }
            >
              {f.enabled ? "Pausieren" : "Fortsetzen"}
            </button>
          )}
          <button
            onClick={() =>
              confirm("Plan löschen?") &&
              act("flow", { action: "delete", id: f.id })
            }
          >
            Plan löschen
          </button>
        </section>
      ))}
      <details>
        <summary>Postfach · {data.inbox.length}</summary>
        {data.inbox.map((m: any) => (
          <p key={m.id}>
            {new Date(m.created).toLocaleString()} · {m.title} · {m.report}
          </p>
        ))}
      </details>
      {!!data.flows.length && (
        <button onClick={() => act("flow", { action: "stop" })}>
          Alle Zeitpläne pausieren
        </button>
      )}
    </section>
  );
}
