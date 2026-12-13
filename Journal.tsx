import { record } from "./artifacts.ts";
import React, { useEffect, useState } from "react";
import { Folder, Download, ArrowUpRight } from "lucide-react";

type Props = {
  data: any;
  open: (id: string) => void;
  search: (query: string, project: string) => Promise<any>;
};
function markdown(rows: any[]) {
  const safe = (s: string) =>
    String(s)
      .replace(/[\\`*_{}[\]()#+.!|<>~-]/g, "\\$&")
      .replace(/[\r\n]+/g, " ");
  const body = rows
    .map((r) =>
      [
        "## " + safe(r.title) + " · " + safe(r.project || "Ohne Projekt"),
        "Chat " + safe(r.id) + " · Nachricht " + r.n + " · " + safe(r.source),
        "    " + r.excerpt.replace(/\r?\n/g, "\n    "),
      ].join("\n\n"),
    )
    .join("\n\n");
  const el = document.createElement("a");
  el.download = "NEXUS-Journal.md";
  el.href = URL.createObjectURL(
    new Blob(["# Lokales Gesprächsjournal · ungeprüfte Auszüge\n\n" + body], {
      type: "text/markdown",
    }),
  );
  el.click();
  void record(
    new Blob(["# Lokales Gesprächsjournal · ungeprüfte Auszüge\n\n" + body]),
    el.download,
  );
  setTimeout(() => URL.revokeObjectURL(el.href), 1000);
}
export default function Journal({ data, open, search }: Props) {
  const [project, J] = useState(""),
    [query, Q] = useState(""),
    [role, R] = useState("");
  const [result, S] = useState<any>(),
    [error, E] = useState("");
  const revision = data.chats
    .map((c: any) =>
      [
        c.id,
        c.updated,
        c.project,
        c.title,
        c.archived,
        c.agent,
        c.messages?.length,
      ].join(":"),
    )
    .join("|");
  useEffect(() => {
    S(undefined);
    E("");
    let pending = true;
    const timer = setTimeout(
      () =>
        search((role ? "role:" + role + " " : "") + query, project)
          .then((r) => {
            if (pending) S(r);
          })
          .catch((e) => {
            if (pending) E(e.message);
          }),
      200,
    );
    return () => {
      pending = false;
      clearTimeout(timer);
    };
  }, [project, query, role, revision]);
  const folders = ["", "\0", ...data.projects.map((p: any) => p.name)];
  const [expanded, toggle] = useState(false);
  return (
    <section className="panel">
      <h2>Gesprächsjournal</h2>
      <p>
        Automatischer lokaler Index aller Chats einschließlich Archiv. Die
        Auszüge sind ungeprüft und werden nicht automatisch als Modellkontext
        verwendet.
      </p>
      <div className="row">
        {folders.map((p) => (
          <button
            key={p}
            aria-pressed={p === project}
            className={p === project ? "primary" : ""}
            onClick={() => J(p)}
          >
            <Folder size={15} />
            {!p ? "Alle" : p === "\0" ? "Ohne Projekt" : p} ·{" "}
            {
              data.chats.filter(
                (c: any) => !p || c.project === (p === "\0" ? "" : p),
              ).length
            }
          </button>
        ))}
      </div>
      <div className="row" style={{ marginBlock: 16 }}>
        <input
          style={{ maxWidth: "100%" }}
          aria-label="Gesprächsjournal durchsuchen"
          value={query}
          maxLength={260}
          placeholder="Nachrichten und Quellen …"
          onChange={(e) => Q(e.target.value)}
        />
        <select
          aria-label="Nachrichtenrolle"
          value={role}
          onChange={(e) => R(e.target.value)}
        >
          <option value="">Alle Rollen</option>
          <option value="user">Eigene Nachrichten</option>
          <option value="assistant">Antworten</option>
        </select>
        <button
          disabled={!result?.rows.length}
          onClick={() => markdown(result.rows)}
        >
          <Download size={15} />
          Auszüge (.md)
        </button>
      </div>
      {error ? (
        <p role="alert">{error}</p>
      ) : !result ? (
        <small>Suche …</small>
      ) : (
        <>
          <small>
            {result.truncated
              ? "Erste 100 Treffer · Suche eingrenzen"
              : result.rows.length + " Treffer"}
          </small>
          {result.rows.slice(0, expanded ? 100 : 3).map((r: any) => (
            <section
              key={r.n}
              style={{
                paddingBlock: 12,
                borderBottom: "1px solid var(--line)",
              }}
            >
              <div className="row">
                <button onClick={() => open(r.id)}>
                  {r.title}
                  <ArrowUpRight size={14} />
                </button>
                <small>
                  {r.project || "Ohne Projekt"} · {r.source} · #{r.n}
                  {r.archived ? " · Archiv" : ""}
                </small>
              </div>
              <p style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>
                {r.excerpt}
              </p>
            </section>
          ))}
          {result.rows.length > 3 && (
            <button onClick={() => toggle(!expanded)}>
              {expanded ? "Einklappen" : "Weitere Treffer"}
            </button>
          )}
        </>
      )}
    </section>
  );
}
