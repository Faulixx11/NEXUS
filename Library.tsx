import { useEffect, useState } from "react";
import { entries, remove, retrieve, warning, type Entry } from "./artifacts.ts";
export default function Library({
  chat,
  open,
}: {
  chat?: string;
  open?: (id: string) => void;
}) {
  const [files, F] = useState<Entry[]>([]),
    [error, E] = useState(""),
    [query, Q] = useState("");
  useEffect(() => {
    const update = () =>
      entries()
        .then((f) => {
          F(f);
          E(warning);
        })
        .catch(() => E("Browser-Speicher nicht verfügbar"));
    update();
    window.addEventListener("artifact", update);
    return () => window.removeEventListener("artifact", update);
  }, []);
  const all = files.filter((x) => !chat || x.chat === chat);
  return (
    <details className="panel">
      <summary>
        Artefakte · {all.length} {error}
      </summary>
      <p>
        Exportkopien in diesem Browserprofil. Bleiben nach Chatlöschung
        erhalten. Löschen der Websitedaten entfernt sie. Keine Synchronisation
        zwischen GitHub und Desktop.
      </p>
      <input
        placeholder="Datei, Projekt oder Bereich"
        value={query}
        onChange={(e) => Q(e.target.value)}
      />
      {all
        .filter((x) =>
          [x.name, x.project, x.origin]
            .join(" ")
            .toLowerCase()
            .includes(query.toLowerCase()),
        )
        .map((x) => (
          <section key={x.id}>
            <h3>
              {x.name} · v{x.version}
            </h3>
            <small>
              {new Date(x.created).toLocaleString()} · {x.origin} · {x.project}{" "}
              · {x.size} Bytes
            </small>
            <p style={{ overflowWrap: "anywhere" }}>SHA-256 {x.hash}</p>
            <div className="row">
              <button
                onClick={async () => {
                  try {
                    const blob = await retrieve(x);
                    const a = document.createElement("a");
                    a.href = URL.createObjectURL(blob);
                    a.download = x.name;
                    a.click();
                    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
                  } catch (e) {
                    E(String(e));
                  }
                }}
              >
                Prüfen & laden
              </button>
              {open && x.chat && (
                <button onClick={() => open(x.chat)}>Zum Chat</button>
              )}
              <button
                onClick={() => {
                  if (confirm("Archivkopie dieser Version löschen?"))
                    remove(x.id).catch((e) => E(String(e)));
                }}
              >
                Version löschen
              </button>
            </div>
          </section>
        ))}
    </details>
  );
}
