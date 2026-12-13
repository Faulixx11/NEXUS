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
  const [busy, B] = useState(false);
  const all = files.filter((x) => !chat || x.chat === chat);
  const selected = all.filter((x) =>
    [x.name, x.project, x.origin]
      .join(" ")
      .toLowerCase()
      .includes(query.toLowerCase()),
  );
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
      <button
        disabled={busy || !selected.length}
        onClick={async () => {
          if (
            !confirm(
              selected.length +
                " Dateien inklusive Versions- und Projektinformationen als unverschlüsseltes ZIP sichern?",
            )
          )
            return;
          B(true);
          try {
            if (
              selected.length > 1000 ||
              selected.reduce((sum, x) => sum + x.size, 0) > 100 * 1024 * 1024
            )
              throw Error(
                "Bitte auf höchstens 1000 Dateien und 100 MiB filtern.",
              );
            const { zipSync, strToU8 } = await import("fflate");
            const bytes: Record<string, Uint8Array> = {};
            const manifest = [];
            for (const x of selected) {
              const path: string =
                String(manifest.length + 1) +
                "-" +
                x.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-110);
              bytes[path] = new Uint8Array(
                await (await retrieve(x)).arrayBuffer(),
              );
              manifest.push({ ...x, path });
            }
            bytes["manifest.json"] = strToU8(JSON.stringify(manifest, null, 2));
            const link = document.createElement("a");
            link.href = URL.createObjectURL(
              new Blob([new Uint8Array(zipSync(bytes, { level: 0 }))], {
                type: "application/zip",
              }),
            );
            link.download = "NEXUS-Artefakte.zip";
            link.click();
            setTimeout(() => URL.revokeObjectURL(link.href), 30000);
            E("");
          } catch (e) {
            E(String(e));
          } finally {
            B(false);
          }
        }}
      >
        {busy ? "Prüfe Dateien …" : "ZIP sichern (" + selected.length + ")"}
      </button>
      {selected.map((x) => (
        <section key={x.id}>
          <h3>
            {x.name} · v{x.version}
          </h3>
          <small>
            {new Date(x.created).toLocaleString()} · {x.origin} · {x.project} ·{" "}
            {x.size} Bytes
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
