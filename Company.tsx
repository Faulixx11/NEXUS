import { record } from "./artifacts.ts";
import React, { useState } from "react";
import {
  Plus,
  Minus,
  MessageSquare,
  ChevronRight,
  Copy,
  Pencil,
  Download,
  Trash2,
  History,
  X,
} from "lucide-react";
import "./company.css";

type Props = {
  page: string;
  data: any;
  act: (action: string, p: any) => Promise<any>;
  chat: (agent: string) => void;
};
export default function Company(props: Props) {
  return <Workspace key={props.page} {...props} />;
}
function Workspace({ page, data, act, chat }: Props) {
  const { agents, projects, memories } = data;
  const memory = page === "Second Brain",
    project = page === "Projects",
    tree = page === "Organisation";
  const kind = memory ? "memory" : project ? "project" : "agent";
  const label = memory ? "Eintrag" : project ? "Projekt" : "Profil";
  const [remote, display] = useState<string[]>([]);
  const [draft, setDraft] = useState<any>(null);
  const [search, find] = useState("");
  const [filter, scope] = useState("");
  const [projectScope, selectProject] = useState("");
  const [agentScope, selectAgent] = useState("");
  const [verified, selectVerified] = useState(false);
  const [history, revisions] = useState<any[] | null>(null);
  const [scale, zoom] = useState(1);
  const [error, warn] = useState("");
  const [busy, lock] = useState(false);
  const entries: any[] = memory ? memories : project ? projects : agents;
  const depts: string[] = Array.from(
    new Set(agents.map((a: any) => a.department)),
  );
  const options = memory
    ? [
        "Owner",
        "Corporate",
        "Department",
        "Agent",
        "Project",
        "Research",
        "Experience",
        "Model",
      ]
    : project
      ? ["Hoch", "Normal", "Niedrig"]
      : depts;
  const key = memory ? "category" : project ? "priority" : "department";
  const shown = entries.filter(
    (a) =>
      (!filter || a[key] === filter) &&
      (!projectScope || a.project === projectScope) &&
      (!agentScope || a.agent === agentScope) &&
      (!verified || a.verified) &&
      Object.values(a).join(" ").toLowerCase().includes(search.toLowerCase()),
  );
  function open(a: any = null) {
    display([]);
    setDraft(a);
    warn("");
    revisions(null);
  }
  function create() {
    open(
      memory
        ? {
            category: filter || "Corporate",
            project: projectScope,
            agent: agentScope,
          }
        : project
          ? { priority: filter || "Normal" }
          : {
              supervisor: "CEO",
              enabled: true,
              department: filter || "Engineering",
            },
    );
  }
  async function save(action: string) {
    lock(true);
    try {
      const answer = await act(action, draft);
      if (answer === false) return;
      if (action === "history") revisions(answer || []);
      else open();
    } catch (e) {
      warn(String(e));
    } finally {
      lock(false);
    }
  }
  function field(
    k: string,
    title: string,
    values?: string[],
    multiline = false,
    optional = false,
  ) {
    const attrs = {
      value: draft[k] ?? "",
      required: !optional,
      onChange: (e: any) => setDraft({ ...draft, [k]: e.target.value }),
    };
    return (
      <label>
        {title}
        {values ? (
          <select {...attrs}>
            {optional && <option value="">Alle</option>}
            {values.map((v) => (
              <option key={v}>{v}</option>
            ))}
          </select>
        ) : multiline ? (
          <textarea rows={5} {...attrs} />
        ) : (
          <input {...attrs} readOnly={k === "name" && draft.edit} />
        )}
      </label>
    );
  }
  function profile(a: any) {
    return (
      <button
        type="button"
        className="co-profile"
        key={a.name}
        onClick={() => open({ ...a, edit: true })}
      >
        <span>{a.name.slice(0, 2).toUpperCase()}</span>
        <div>
          <strong>{a.name}</strong>
          <small>
            {!a.enabled
              ? "Deaktiviert"
              : a.name === a.role
                ? a.department
                : a.role}
          </small>
        </div>
        <ChevronRight size={15} />
      </button>
    );
  }
  function branch(a: any): React.ReactNode {
    const children = agents.filter((b: any) => b.supervisor === a.name);
    return (
      <div key={a.name}>
        {profile(a)}
        {children.length > 0 && (
          <details open={a.name === "CEO"}>
            <summary>
              {children.length} direkte Profile ·{" "}
              {Array.from(
                new Set<string>(children.map((c: any) => c.department)),
              ).join(", ")}
            </summary>
            <div className="co-branch">{children.map(branch)}</div>
          </details>
        )}
      </div>
    );
  }
  const names = agents.map((a: any) => a.name);
  const noun = memory ? "Wissenseinträge" : project ? "Projekte" : "Profile";
  return (
    <section className="co">
      {draft ? (
        <form
          className="panel"
          onSubmit={(e) => {
            e.preventDefault();
            save(kind);
          }}
        >
          <div className="row">
            <strong>
              {draft.edit
                ? draft.name || "Eintrag bearbeiten"
                : label + " erstellen"}
            </strong>
            <button
              type="button"
              aria-label="Schließen"
              style={{ marginLeft: "auto" }}
              onClick={() => open()}
            >
              <X size={16} />
            </button>
          </div>
          {memory ? (
            <>
              {field("content", "Inhalt", undefined, true)}
              {field("source", "Quelle")}
              {field("category", "Kategorie", options)}
              {field(
                "project",
                "Projektzugriff",
                projects.map((p: any) => p.name),
                false,
                true,
              )}
              {field("agent", "Agentenzugriff", names, false, true)}
              <label>
                <input
                  type="checkbox"
                  checked={!!draft.verified}
                  onChange={(e) =>
                    setDraft({ ...draft, verified: e.target.checked })
                  }
                />{" "}
                Vom Owner geprüft und für Abruf freigegeben
              </label>
              <small>
                Die Kategorie dient nur der Sortierung. Zugriff oben begrenzen.
                Freigegebene Inhalte und Quellen können als Kontext an die
                gewählte KI gesendet werden.
              </small>
            </>
          ) : project ? (
            <>
              {field("name", "Name")}
              {field("goal", "Ziel", undefined, true)}
              {field(
                "repo",
                "Repository oder Ablage · nur Referenz",
                undefined,
                false,
                true,
              )}
              {field("priority", "Priorität", options)}
            </>
          ) : (
            <>
              {field("name", "Name")}
              {field("role", "Rolle")}
              {field("department", "Abteilung")}
              {draft.name !== "CEO" &&
                field(
                  "supervisor",
                  "Berichtet an",
                  names.filter((n: string) => n !== draft.name),
                )}
              {field(
                "instructions",
                "Arbeitsanweisungen",
                undefined,
                true,
                true,
              )}
              <label>
                <input
                  type="checkbox"
                  checked={!!draft.enabled}
                  onChange={(e) =>
                    setDraft({ ...draft, enabled: e.target.checked })
                  }
                />{" "}
                Aktiviert
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={!!draft.memory}
                  onChange={(e) =>
                    setDraft({ ...draft, memory: e.target.checked })
                  }
                />{" "}
                Relevante geprüfte Einträge aus Second Brain für den Chat laden
              </label>
            </>
          )}
          {project && draft.edit && (
            <section>
              <h3>GitHub öffentlich lesen</h3>
              <p>
                Gespeicherte Referenz als owner/repo. Jeder Klick übermittelt
                diese Referenz an GitHub und lädt bis zu zehn Einträge.
              </p>
              <div className="row">
                {["branches", "commits", "issues", "pulls", "ci"].map(
                  (section) => (
                    <button
                      type="button"
                      disabled={busy}
                      key={section}
                      onClick={async () => {
                        lock(true);
                        warn("");
                        display([]);
                        try {
                          const rows = await act("github", {
                            name: draft.name,
                            section,
                          });
                          display(rows.length ? rows : ["Keine Einträge"]);
                        } catch (e: any) {
                          warn(e.message);
                        } finally {
                          lock(false);
                        }
                      }}
                    >
                      {section}
                    </button>
                  ),
                )}
              </div>
              {remote.map((entry, i) => (
                <p key={i}>{entry}</p>
              ))}
            </section>
          )}
          {error && <p role="alert">{error}</p>}
          <div className="row">
            <button disabled={busy} className="primary">
              Speichern
            </button>
            {draft.edit && kind === "agent" && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    open({
                      ...draft,
                      name: "",
                      edit: false,
                      supervisor: draft.supervisor || "CEO",
                    })
                  }
                >
                  <Copy size={15} /> Duplizieren
                </button>
                <button
                  type="button"
                  disabled={!draft.enabled}
                  onClick={() => chat(draft.name)}
                >
                  <MessageSquare size={15} /> Chat
                </button>
              </>
            )}
            {draft.id && memory && (
              <>
                <button type="button" onClick={() => save("history")}>
                  <History size={15} /> Historie
                </button>
                <button
                  type="button"
                  onClick={() =>
                    confirm("Eintrag mit Historie löschen?") && save("forget")
                  }
                >
                  <Trash2 size={15} /> Löschen
                </button>
              </>
            )}
          </div>
          {history && (
            <>
              <h4>{history.length} frühere Versionen</h4>
              {history.map((h, i) => (
                <div key={i}>
                  <small>
                    {new Date(h.updated).toLocaleString("de")} · {h.source}
                  </small>
                  <p>{h.content}</p>
                </div>
              ))}
            </>
          )}
        </form>
      ) : (
        <>
          <div className="row">
            <input
              placeholder={noun + " suchen …"}
              aria-label="Suche"
              value={search}
              onChange={(e) => find(e.target.value)}
            />
            <select
              aria-label="Filter"
              value={filter}
              onChange={(e) => scope(e.target.value)}
            >
              <option value="">
                {memory
                  ? "Alle Kategorien"
                  : project
                    ? "Alle Prioritäten"
                    : "Alle Abteilungen"}
              </option>
              {options.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
            <button className="primary" onClick={create}>
              <Plus size={16} /> {label}
            </button>
            {memory && !!shown.length && (
              <button
                onClick={() => {
                  const el = document.createElement("a");
                  el.href = URL.createObjectURL(
                    new Blob([JSON.stringify(shown, null, 2)], {
                      type: "application/json",
                    }),
                  );
                  el.download = "Wissen.json";
                  void record(
                    new Blob([JSON.stringify(shown, null, 2)]),
                    el.download,
                  );
                  el.click();
                  setTimeout(() => URL.revokeObjectURL(el.href), 5000);
                }}
              >
                <Download size={15} /> Export
              </button>
            )}
          </div>
          {memory && !!entries.length && (
            <div className="row" style={{ marginTop: 10 }}>
              <select
                aria-label="Projekt filtern"
                value={projectScope}
                onChange={(e) => selectProject(e.target.value)}
              >
                <option value="">Alle Projekte</option>
                {projects.map((p: any) => (
                  <option key={p.name}>{p.name}</option>
                ))}
              </select>
              <select
                aria-label="Agent filtern"
                value={agentScope}
                onChange={(e) => selectAgent(e.target.value)}
              >
                <option value="">Alle Agenten</option>
                {names.map((n: string) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <label>
                <input
                  type="checkbox"
                  checked={verified}
                  onChange={(e) => selectVerified(e.target.checked)}
                />{" "}
                Nur geprüfte Einträge
              </label>
            </div>
          )}
          <p>
            {shown.length} {noun}
            {kind === "agent"
              ? " · Aktivierte Profile starten erst mit einem Auftrag."
              : ""}
          </p>
          {!shown.length ? (
            <div className="panel">
              {entries.length
                ? "Keine Treffer."
                : memory
                  ? "Halte Erkenntnisse mit ihrer Quelle fest. Du entscheidest, welche Einträge für Chats freigegeben sind."
                  : "Lege ein Projekt an, um Chats, Missionen und Wissen zuzuordnen."}
            </div>
          ) : tree && !filter && !search ? (
            <>
              <div className="row">
                <strong>Owner · Du</strong>
                <button
                  aria-label="Verkleinern"
                  onClick={() => zoom(Math.max(0.6, scale - 0.1))}
                >
                  <Minus size={14} />
                </button>
                <button
                  aria-label="Vergrößern"
                  onClick={() => zoom(Math.min(1.6, scale + 0.1))}
                >
                  <Plus size={14} />
                </button>
              </div>
              <div className="co-tree">
                <div style={{ zoom: scale }}>
                  {agents.filter((a: any) => !a.supervisor).map(branch)}
                </div>
              </div>
            </>
          ) : (
            <div className="co-grid">
              {shown.map((a) =>
                kind === "agent" ? (
                  profile(a)
                ) : (
                  <button
                    className="co-entry"
                    key={a.id || a.name}
                    onClick={() => open({ ...a, edit: true })}
                  >
                    <small>
                      {memory
                        ? a.category +
                          " · " +
                          (a.verified ? "Geprüft" : "Ungeprüft")
                        : "Priorität · " + a.priority}
                      <Pencil size={14} />
                    </small>
                    <strong>{a.name || a.content}</strong>
                    <small>
                      {memory
                        ? [
                            a.source,
                            a.project,
                            a.agent,
                            new Date(a.updated).toLocaleDateString("de"),
                          ]
                            .filter(Boolean)
                            .join(" · ")
                        : a.goal}
                    </small>
                  </button>
                ),
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
