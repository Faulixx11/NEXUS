import { correctionDraft } from "./intelligence.ts";
import { useState } from "react";
function Correction({ step }: { step: any }) {
  const [issue, set] = useState(""),
    [copied, mark] = useState(false);
  const draft = correctionDraft(step, issue);
  return (
    <details>
      <summary>Korrekturauftrag entwerfen</summary>
      <p>
        Nur für diesen Schritt. Im zugehörigen Chat überprüfen und selbst
        senden.
      </p>
      <textarea
        aria-label="Konkreter Befund"
        placeholder="Welcher Punkt ist falsch? Welche Prüfung fehlt?"
        value={issue}
        maxLength={900}
        onChange={(e) => {
          set(e.target.value);
          mark(false);
        }}
      />
      <pre style={{ whiteSpace: "pre-wrap" }}>{draft}</pre>
      <button
        disabled={!issue.trim() && !step.error}
        onClick={async () => {
          await navigator.clipboard.writeText(draft);
          mark(true);
        }}
      >
        {copied ? "Kopiert" : "Entwurf kopieren"}
      </button>
    </details>
  );
}
export default function Live({
  data,
  open,
  id,
}: {
  data: any;
  open: (x: string) => void;
  id?: string;
}) {
  const [agent, A] = useState(""),
    [status, S] = useState(""),
    [baseline, B] = useState(""),
    [target, T] = useState("");
  const runs = data.runs.filter(
    (r: any) => !id || r.steps.some((s: any) => s.chat === id),
  );
  const steps = runs.flatMap((r: any) =>
    r.steps.map((s: any) => ({ ...s, project: r.project })),
  );
  const view = steps.filter(
    (s: any) =>
      (!agent || agent === s.agent) && (!status || status === s.status),
  );
  const select = (title: string, value: string, set: (v: string) => void) => (
    <select
      aria-label={title}
      style={{ maxWidth: "100%" }}
      value={value}
      onChange={(e) => set(e.target.value)}
    >
      <option value="">{title}</option>
      {runs
        .filter((r: any) => r.status === "completed")
        .map((r: any) => (
          <option key={r.id} value={r.id}>
            {r.request.runtime} · {r.text.slice(0, 40)} ·{" "}
            {new Date(r.created).toLocaleString()}
          </option>
        ))}
    </select>
  );
  const left = runs.find((r: any) => r.id === baseline),
    right = runs.find((r: any) => r.id === target);
  const totals = (r: any) =>
    r.steps.every((s: any) => Number.isFinite(s.tokens) && s.attempts === 1)
      ? r.steps.reduce((n: number, s: any) => n + s.tokens, 0)
      : null;
  const a = left && totals(left),
    b = right && totals(right);
  return (
    <section className="panel">
      <h2>
        Agenten · {steps.filter((s: any) => s.status === "running").length}{" "}
        aktiv
      </h2>
      <div className="row">
        {[
          ["Rolle", "agent", agent, A],
          ["Status", "status", status, S],
        ].map(([label, key, value, set]: any) => (
          <select
            aria-label={label}
            key={key}
            value={value}
            onChange={(e) => set(e.target.value)}
          >
            <option value="">{label} · alle</option>
            {Array.from(
              new Set<string>(steps.map((s: any) => s[key]).filter(Boolean)),
            ).map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        ))}
      </div>
      <div style={{ maxHeight: 290, overflow: "auto" }}>
        {view.length === 0 && <p>Keine passenden Arbeitsschritte.</p>}
        {view.slice(0, 100).map((s: any, i: number) => (
          <details key={s.chat + i}>
            <summary>
              {s.start ? new Date(s.start).toLocaleString() : "Ausstehend"} ·{" "}
              {s.agent || "Chat"} · {s.status}
            </summary>
            <p>
              {s.taskClass || "Altbestand"} · {s.task}
            </p>
            <small>
              {s.deps.length
                ? "Eingaben von " + s.deps.join(", ")
                : "Keine Vorgänger"}{" "}
              · Versuche {s.attempts}
            </small>
            <small>
              {s.project} · {s.runtime} {s.model} {s.effort} · {s.ms ?? "–"} ms
              · {s.tokens ?? "–"} Tokens
            </small>
            <p>{s.error || s.reason}</p>
            <button onClick={() => open(s.chat)}>Zum Gespräch</button>
            {(s.answer || s.error) && <Correction step={s} />}
          </details>
        ))}
      </div>
      {!id && (
        <details>
          <summary>Verbrauch vergleichen</summary>
          <p>
            Zwei abgeschlossene Läufe mit gleichem Auftrag und Projekt wählen.
            Gemeldete Tokens sind kein Maß für das verbleibende Plus-Limit.
            Verlauf und Qualität können abweichen.
          </p>
          {select("Referenz", baseline, B)}
          {select("Vergleich", target, T)}
          {left && right && (
            <p>
              {left === right ||
              left.text !== right.text ||
              left.project !== right.project
                ? "Bitte zwei verschiedene Läufe mit gleichem Text und Projekt wählen."
                : a == null || b == null
                  ? "Unbekannt · Tokenangaben fehlen oder es gab Wiederholungen."
                  : a +
                    " → " +
                    b +
                    " Tokens · " +
                    Math.abs(b - a) +
                    (b > a ? " mehr" : b < a ? " weniger" : " Differenz") +
                    " · " +
                    left.steps.length +
                    " → " +
                    right.steps.length +
                    " Schritte"}
            </p>
          )}
        </details>
      )}
    </section>
  );
}
