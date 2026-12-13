import React, { useState } from "react";
import { FolderTree, Plus } from "lucide-react";
import type { cabinet } from "./cabinet.ts";
type State = ReturnType<ReturnType<typeof cabinet>["state"]>;
type Props = {
  data: any;
  act: (a: string, p: any) => Promise<any>;
  open: (id: string) => void;
};

export default function Cabinet({ data, act, open }: Props) {
  const { entries, folders }: State = data.cabinet;
  const [folder, F] = useState(""),
    [query, Q] = useState(""),
    [tag, T] = useState("");
  const [ids, I] = useState<string[]>([]),
    [dest, D] = useState(""),
    [editor, E] = useState<any>(null);
  const [error, warn] = useState(""),
    [locked, lock] = useState(false);
  const map = new Map(folders.map((f) => [f.id, f]));
  const items = new Map(entries.map((e) => [e.id, e]));
  const options = folders
    .map((f) => {
      let current = map.get(f.id);
      const names: string[] = [];
      while (current) {
        names.unshift(current.name);
        current = map.get(current.parent || "");
      }
      return { ...f, path: names.join(" / ") };
    })
    .sort((a, b) => a.path.localeCompare(b.path));
  const paths = new Map(options.map((f) => [f.id, f.path]));
  const selected = map.get(folder);
  const auto = [
    ...new Set(entries.filter((e) => !e.folder).map((e) => e.automatic)),
  ].sort();
  const rows = data.chats.filter((c: any) => {
    const entry = items.get(c.id);
    return (
      entry &&
      (!folder || (entry.folder || "auto:" + entry.automatic) === folder) &&
      [c.title, ...entry.tags.map((t) => "#" + t)]
        .join(" ")
        .toLowerCase()
        .includes(query.toLowerCase())
    );
  });
  async function submit(p: any) {
    lock(true);
    warn("");
    try {
      const answer = await act("cabinet", p);
      if (p.action === "folder") {
        F(answer);
        E(null);
      }
      if (p.action === "remove") {
        F("");
        D("");
        E(null);
      }
      I([]);
      T("");
    } catch (e) {
      warn(e instanceof Error ? e.message : "Ablage nicht geändert");
    } finally {
      lock(false);
    }
  }
  const opts = options.map((f) => (
    <option key={f.id} value={f.id}>
      {f.path}
    </option>
  ));
  return (
    <details className="panel">
      <summary>
        <FolderTree size={16} /> Ordner & Tags · {folders.length} eigene Ordner
      </summary>
      <p>
        Alle Chats einschließlich Archiv. Manuelle Zuordnung hat Vorrang. Danach
        gelten Regeln für Projekt und Agent, Projekt allein oder Agent allein.
        Sonst erfolgt die Ablage nach Projekt und Agent.
      </p>
      <div className="row">
        <select
          aria-label="Ordner öffnen"
          value={folder}
          onChange={(e) => {
            F(e.target.value);
            I([]);
            E(null);
            warn("");
          }}
        >
          <option value="">Alle Ordner</option>
          <optgroup label="Eigene Ordner">{opts}</optgroup>
          <optgroup label="Automatisch">
            {auto.map((a) => (
              <option key={a} value={"auto:" + a}>
                {a}
              </option>
            ))}
          </optgroup>
        </select>
        <button
          onClick={() =>
            E({ name: "", parent: selected?.id || "", agent: "", project: "" })
          }
        >
          <Plus />
          Ordner
        </button>
        {selected && (
          <button onClick={() => E(selected)}>Ordner bearbeiten</button>
        )}
      </div>
      {editor && (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            submit({ ...editor, action: "folder" });
          }}
        >
          <div className="row">
            <input
              required
              aria-label="Ordnername"
              maxLength={80}
              placeholder="Ordnername"
              value={editor.name}
              onChange={(e) => E({ ...editor, name: e.target.value })}
            />
            <select
              aria-label="Übergeordneter Ordner"
              value={editor.parent || ""}
              onChange={(e) => E({ ...editor, parent: e.target.value })}
            >
              <option value="">Oberste Ebene</option>
              {opts}
            </select>
          </div>
          <p>Optionale automatische Ablage für bestehende und neue Chats</p>
          <div className="row">
            {["project", "agent"].map((k) => (
              <select
                key={k}
                aria-label={k === "agent" ? "Agentenregel" : "Projektregel"}
                value={editor[k]}
                onChange={(e) => E({ ...editor, [k]: e.target.value })}
              >
                <option value="">
                  {k === "agent" ? "Keine Agentenregel" : "Keine Projektregel"}
                </option>
                {data[k + "s"].map((item: any) => (
                  <option key={item.name}>{item.name}</option>
                ))}
              </select>
            ))}
            <button className="primary" disabled={locked}>
              Speichern
            </button>
            <button type="button" onClick={() => E(null)}>
              Schließen
            </button>
            {editor.id && (
              <button
                type="button"
                disabled={locked}
                onClick={() =>
                  confirm(
                    "Ordner und Regel löschen? Alle Chats bleiben erhalten.",
                  ) && submit({ action: "remove", id: editor.id })
                }
              >
                Ordner löschen
              </button>
            )}
          </div>
        </form>
      )}
      <div className="row" style={{ marginBlock: 12 }}>
        <input
          placeholder="Titel oder #Tag"
          value={query}
          onChange={(e) => {
            Q(e.target.value);
            I([]);
          }}
        />
        <button
          disabled={!rows.length}
          onClick={() =>
            I(ids.length ? [] : rows.slice(0, 1000).map((c: any) => c.id))
          }
        >
          {ids.length
            ? "Auswahl aufheben"
            : "Auswählen (" + Math.min(rows.length, 1000) + ")"}
        </button>
      </div>
      {!!ids.length && (
        <div className="row">
          <select
            aria-label="Zielordner"
            value={dest}
            onChange={(e) => D(e.target.value)}
          >
            <option value="">Automatik wiederherstellen</option>
            {opts}
          </select>
          <button
            disabled={locked}
            onClick={() => submit({ action: "move", ids, folder: dest })}
          >
            {ids.length} zuordnen
          </button>
          <input
            placeholder="Tag"
            value={tag}
            maxLength={80}
            onChange={(e) => T(e.target.value)}
          />
          <button
            disabled={locked || !tag.trim()}
            onClick={() => submit({ action: "tag", ids, tag })}
          >
            Tag hinzufügen
          </button>
          <button
            disabled={locked || !tag.trim()}
            onClick={() => submit({ action: "untag", ids, tag })}
          >
            Tag entfernen
          </button>
        </div>
      )}
      {error && <p role="alert">{error}</p>}
      <div style={{ maxHeight: 340, overflow: "auto" }}>
        {!rows.length && <p>Keine Chats in dieser Auswahl.</p>}
        {rows.map((c: any) => {
          const entry = items.get(c.id)!;
          return (
            <div key={c.id} className="line row">
              <input
                type="checkbox"
                aria-label={"Auswählen " + c.title}
                checked={ids.includes(c.id)}
                onChange={(e) =>
                  I(
                    e.target.checked
                      ? [...ids, c.id]
                      : ids.filter((x) => x !== c.id),
                  )
                }
              />
              <button onClick={() => open(c.id)}>{c.title}</button>
              <small>
                {paths.get(entry.folder) || entry.automatic} ·{" "}
                {entry.manual ? "manuell" : "automatisch"}
                {c.archived ? " · Archiv" : ""}
              </small>
              {entry.tags.map((t) => (
                <button
                  key={t}
                  onClick={() => {
                    Q("#" + t);
                    I([]);
                  }}
                >
                  #{t}
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </details>
  );
}
