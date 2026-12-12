import { useState } from "react";
import type { handoffs } from "./handoff.ts";

type Plans = ReturnType<ReturnType<typeof handoffs>["list"]>;
type Props = {
  data: { handoffs?: Plans };
  act: (a: string, p: any) => Promise<any>;
  open: (id: string) => void;
  id: string;
};

export default function Handoff({ data, act, open, id }: Props) {
  const plan = data.handoffs?.find((p) => p.steps.some((s) => s.id === id));
  if (!plan) return null;
  const step = plan.steps.find((s) => s.id === id)!;
  return (
    <details className="panel" open={!plan.done}>
      <summary>
        Manuelle Übergabe · {plan.steps.filter((t) => t.answer).length} /{" "}
        {plan.steps.length} importiert
      </summary>
      <p>
        Öffne den nächsten bereiten Schritt. Prüfe den Auftrag, bevor du ihn bei
        ChatGPT einfügst.
      </p>
      <div className="row" style={{ flexWrap: "wrap" }}>
        {plan.steps.map((s) => (
          <button
            key={s.id}
            disabled={s.id === id}
            title={s.task}
            onClick={() => open(s.id)}
          >
            {s.agent} · {s.status}
          </button>
        ))}
      </div>
      {step.prompt ? (
        <Transfer key={id} id={id} prompt={step.prompt} act={act} />
      ) : (
        !step.answer && (
          <p>
            {step.agent} · {step.status}{" "}
            {step.deps.length > 0 && " · Benötigt " + step.deps.join(", ")}
          </p>
        )
      )}
    </details>
  );
}

function Transfer({
  id,
  prompt,
  act,
}: {
  id: string;
  prompt: string;
  act: Props["act"];
}) {
  const [text, set] = useState("");
  const [status, notify] = useState("");
  const [busy, lock] = useState(false);
  const style = { width: "100%", minHeight: 90, padding: 12, marginBlock: 10 };
  return (
    <div>
      <textarea
        readOnly
        aria-label="Auftrag zur Übergabe"
        style={style}
        value={prompt}
      />
      <div className="row" style={{ flexWrap: "wrap" }}>
        <button
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(prompt);
              notify("Auftrag kopiert");
            } catch {
              notify("Bitte Auftrag markieren und manuell kopieren.");
            }
          }}
        >
          Auftrag kopieren
        </button>
        <a
          href="https://chatgpt.com/"
          rel="noopener noreferrer"
          target="_blank"
        >
          ChatGPT öffnen ↗
        </a>
      </div>
      <textarea
        style={style}
        placeholder="Antwort aus ChatGPT hier einfügen"
        aria-label="Manuelles Ergebnis"
        value={text}
        onChange={(e) => set(e.target.value)}
      />
      <button
        className="primary"
        disabled={!text.trim() || busy}
        onClick={async () => {
          lock(true);
          try {
            await act("acceptHandoff", { id, text });
          } catch (e) {
            notify(String(e));
          } finally {
            lock(false);
          }
        }}
      >
        Ergebnis übernehmen
      </button>
      <p role="status">{status}</p>
    </div>
  );
}
