import LocalCanvas from "./LocalCanvas.tsx";
import Library from "./Library.tsx";
import { bindArtifacts, record } from "./artifacts.ts";
import { orchestrate } from "./intelligence.ts";
import FlowPanel from "./FlowPanel.tsx";
import Cabinet from "./Cabinet.tsx";
import Studio from "./Studio.tsx";
import Tools from "./Tools.tsx";
import Live from "./Live.tsx";
import Atlas from "./Atlas.tsx";
import Handoff from "./Handoff.tsx";
import { automaticTeam, folders, teamRuntime } from "./intelligence.ts";
import { calculate, findPrevious } from "./efficiency.ts";
import Journal from "./Journal.tsx";
import FollowPanel from "./FollowPanel.tsx";
import Lab from "./Lab.tsx";
import Sources from "./Sources.tsx";
import { graph } from "./intelligence.ts";
import Workspace from "./Workspace.tsx";
import RunPanel from "./RunPanel.tsx";
import React, { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Layers,
  PanelLeft,
  ChevronRight,
  Command,
  Orbit,
  MessagesSquare,
  Network,
  ScanLine,
  Folder,
  Users,
  Boxes,
  Gauge,
  BrainCircuit,
  FlaskConical,
  ShieldCheck,
  Zap,
  Plug,
  Settings,
  Plus,
  ArrowUp,
  ArrowUpRight,
  Activity,
  Clock3,
  CheckCircle2,
  Search,
  Paperclip,
  SlidersHorizontal,
  Cpu,
  Square,
  AudioLines,
  X,
  CircleDot,
  MessageSquareText,
  ChevronDown,
} from "lucide-react";
import Markdown from "react-markdown";
import gfm from "remark-gfm";
import Company from "./Company.tsx";
import "./style.css";
const names = [
  "Command Center",
  "Executive Chat",
  "Conversations",
  "Organisation",
  "Mission Control",
  "Projects",
  "Agent Studio",
  "Model Intelligence",
  "Resource Center",
  "Second Brain",
  "Coding Workspace",
  "Quality Control",
  "Automations",
  "Integrations",
  "Company Settings",
  "Research",
  "Studio",
];
const icons = [
  Layers,
  AudioLines,
  MessagesSquare,
  Network,
  ScanLine,
  Folder,
  Users,
  Boxes,
  Gauge,
  BrainCircuit,
  FlaskConical,
  ShieldCheck,
  Zap,
  Plug,
  Settings,
  Search,
  Boxes,
];
const modes = ["Eco", "Balanced", "Performance", "Maximum", "Manual"];
const post = (a: string, p: any = {}) =>
  fetch("/api", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ a, p }),
  });
async function api(a: string, p?: any) {
  const r = await post(a, p),
    data = await r.json();
  if (!r.ok) throw Error(data.error);
  return data;
}
function download(data: any) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)]));
  a.download = "nexus.json";
  void record(new Blob([JSON.stringify(data, null, 2)]), a.download);
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function Wave() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const ctx = ref.current!.getContext("2d")!;
    for (let j = 0; j < 68; j++) {
      ctx.beginPath();
      for (let i = 0; i < 1100; i += 3) {
        const x = i / 1100,
          y =
            183 +
            j * 2.15 +
            Math.sin(8 * x + j * 0.037) * 32 -
            133 * Math.exp(-((x - 0.67 - j * 0.004) ** 2) / 0.024) +
            26 * Math.cos(17 * x - j * 0.045);
        ctx.lineTo(i, y);
        if (i % 12 === 0) {
          ctx.fillStyle =
            "rgba(113,255,215," + (0.3 + 0.5 * Math.sin(j / 20)) + ")";
          ctx.fillRect(i, y, 2, 2);
        }
      }
      ctx.strokeStyle =
        "rgba(77,236,198," + (0.13 + 0.105 * Math.cos(j * 0.17)) + ")";
      ctx.lineWidth = 1.15;
      ctx.stroke();
    }
  }, []);
  return <canvas ref={ref} width="1100" height="360" />;
}
// Preferences belong to this browser and origin. Never store credentials here.
function read<T>(key: string, fallback: T): T {
  try {
    return (
      JSON.parse(localStorage.getItem("nexus.ui." + key) ?? "null") ?? fallback
    );
  } catch {
    return fallback;
  }
}
function save(key: string, value: unknown) {
  try {
    if (value === "") localStorage.removeItem("nexus.ui." + key);
    else localStorage.setItem("nexus.ui." + key, JSON.stringify(value));
  } catch {
    /* private browsing or storage quota */
  }
}
function preference<T>(key: string, initial: T) {
  const [v, set] = useState<T>(() => read(key, initial));
  return [
    v,
    (value: T) => {
      save(key, value);
      set(value);
    },
  ] as const;
}
function scoped(key: string) {
  const [settings, setSettings] = useState<Record<string, string>>({});
  return [
    settings[key] ?? read(key, ""),
    (v: string) => {
      save(key, v);
      setSettings((old) => ({ ...old, [key]: v }));
    },
  ] as const;
}
function App() {
  const [expert, expand] = preference("expert", false);
  const [inspect, inspectSet] = preference("inspect", false);

  const [thread, threadSet] = useState("");
  const [account, choose] = useState("");
  const [folder, setFolder] = useState("");
  const [who, setWho] = useState("");
  const [query, setQuery] = useState("");
  const [streamId, streamTo] = useState("");
  const [d, set] = useState<any>(),
    [page, P] = preference("page", 1),
    [menu, M] = useState(innerWidth > 850),
    [q, Q] = useState(""),
    [palette, K] = useState(false),
    [msg, E] = useState(""),
    [pins, pin] = preference<string[]>("pins", []),
    [sort, order] = preference("sort", "Datum"),
    [drafts, setDrafts] = useState<Record<string, string>>({}),
    [id, I] = preference("chat", ""),
    [live, L] = useState(""),
    [busy, B] = useState(false),
    [auth, A] = useState<any>({}),
    [models, F] = useState<any[]>([]),
    [model, U] = scoped("model." + id),
    [effort, H] = scoped("effort." + id),
    [runtime, R] = preference("runtime", "Auto"),
    [project, J] = preference("project", ""),
    [probe, V] = useState(""),
    [arch, W] = preference("archive", false);
  const slot = page === 1 ? "chat." + id : page === 4 ? "mission" : "home";
  const draft = drafts[slot] ?? read("draft." + slot, "");
  function T(value: string, key = slot) {
    save("draft." + key, value);
    setDrafts((old) => ({ ...old, [key]: value }));
  }
  async function attach(file?: File) {
    if (!file || file.size > 120000 || !/\.(txt|md|csv|json)$/i.test(file.name))
      return E("Textdatei bis 120 KB wählen");
    const content = await file.text();
    T(read("draft." + slot, "") + "\n" + content);
  }
  const refresh = async () => {
    const data = await api("state");
    set(data);
    return data;
  };
  async function status() {
    const s = await api("status");
    A(s);
    choose(s.account || "");
    if (s.connected) {
      const available = await api("models");
      F(available);
      const selected = available.find((x: any) => x.id === model);
      if (model && !selected) {
        U("");
        H("");
      } else if (
        effort &&
        !(selected ? [selected] : available).some((m: any) =>
          m.efforts.includes(effort),
        )
      )
        H("");
    } else F([]);
  }
  useEffect(() => {
    refresh()
      .then((data) => {
        if (id && !data.chats.some((x: any) => x.id === id)) I("");
        if (project && !data.projects.some((x: any) => x.name === project))
          J("");
        if (!data.demo) return status();
      })
      .catch((e) => E(e.message));
    function keys(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key === "k") {
        e.preventDefault();
        Q("");
        K(true);
      }
      if (e.key === "Escape") K(false);
    }
    function error(e: PromiseRejectionEvent) {
      E(e.reason.message);
    }
    window.addEventListener("keydown", keys);
    window.addEventListener("unhandledrejection", error);
    return () => {
      window.removeEventListener("keydown", keys);
      window.removeEventListener("unhandledrejection", error);
    };
  }, []);
  useEffect(() => {
    if (!d) return;
    const events = new EventSource("/events");
    events.onmessage = () => refresh().catch((e) => E(e.message));
    return () => events.close();
  }, [!!d]);
  const scrollKey = "scroll." + page + "." + (page === 1 ? id : "");
  const follow = useRef(true);
  useEffect(() => {
    if (!d) return;
    history.scrollRestoration = "manual";
    const remember = () => {
      save(scrollKey, window.scrollY);
      follow.current =
        window.innerHeight + window.scrollY >
        document.documentElement.scrollHeight - 160;
    };
    const position = read<number | null>(scrollKey, null);
    if (position !== null) window.scrollTo(0, position);
    else if (page === 1)
      document.getElementById("bottom")?.scrollIntoView({ block: "end" });
    else window.scrollTo(0, 0);
    remember();
    window.addEventListener("scroll", remember);
    return () => window.removeEventListener("scroll", remember);
  }, [scrollKey, !!d]);
  useEffect(() => {
    if (live && follow.current)
      document.getElementById("bottom")?.scrollIntoView({ block: "end" });
  }, [live]);
  if (!d) return <main>{msg || "NEXUS startet …"}</main>;
  const c = d.chats.find((x: any) => x.id === id);
  bindArtifacts(
    [1, 16].includes(page) && c ? id : "",
    [1, 16].includes(page) && c ? c.project : project,
    names[page],
  );
  const current = d.runs.find(
    (r: any) =>
      r.status === "running" && r.steps.some((step: any) => step.chat === id),
  );
  const recovered = current?.steps.find((s: any) => s.chat === id);
  function go(i: number) {
    P(i);
    Q("");
    K(false);
    if (innerWidth <= 850) M(false);
  }
  async function act(a: string, p?: any) {
    const out = await api(a, p);
    await refresh();
    return out;
  }
  const company = (action: string, data: any) =>
    act("company", { action, data });
  async function chat(agent = "", title = "Neuer Chat") {
    const key = await act("new", { agent, project, title });
    I(key);
    go(1);
    return key;
  }
  const groups = folders(d);
  const pick = (text: string) =>
    runtime === "Auto" &&
    (page !== 1 || !c || c.agent === "CEO") &&
    automaticTeam(text)
      ? "CEO Plus"
      : runtime;
  const destination = (role: string, text: string) =>
    teamRuntime(role, text, d.rules[role]?.runtime);
  async function send(retry = false) {
    if (busy || (current && page === 1)) return;
    const text = retry ? c.messages.at(-1).content : draft.trim();
    if (!text) return;
    const chosen = pick(text);
    if (chosen === "Textprüfung") {
      await act("create", {
        text,
        project: c && page === 1 ? c.project : project,
      });
      T("");
      go(4);
      return;
    }
    if (
      ["CEO-Team", "CEO Plus"].includes(chosen) &&
      !confirm(
        chosen === "CEO Plus"
          ? orchestrate(text, runtime === "CEO Plus" && !!query.trim(), d)
              .map((x) => x[0] + " (" + destination(x[0], text) + ")")
              .join(" + ") +
              " → CEO (" +
              destination("CEO", text) +
              "). " +
              (orchestrate(text, runtime === "CEO Plus" && !!query.trim(), d)
                .length +
                1) +
              " Plananfragen starten? Fachrollen erhalten bis zu vier vorherige Nachrichten mit je bis zu 500 Zeichen." +
              (runtime === "CEO Plus" && query.trim()
                ? " An Crossref senden (auch bei Fortsetzung nach Abruffehler): " +
                  query.trim()
                : "")
          : "Drei Plananfragen starten? Fachrollen erhalten bis zu vier vorherige Nachrichten mit je bis zu 500 Zeichen.",
      )
    )
      return;
    const local = chosen === "Auto" && calculate(text) !== undefined;
    if (
      !local &&
      !["Manuell", "ChatGPT-Team"].includes(chosen) &&
      !auth.connected
    ) {
      go(13);
      return;
    }
    B(true);
    E("");
    try {
      const key = page === 1 && c ? id : await chat("CEO", text.slice(0, 52));
      if (c && c.id === key && c.title === "Neuer Chat" && !c.messages.length)
        await act("edit", {
          id: key,
          agent: c.agent,
          project: c.project,
          title: text.replace(/\s+/g, " ").slice(0, 60),
        });
      if (local) {
        await act("math", { id: key, text });
        T("");
        return;
      }
      if (chosen === "ChatGPT-Team") {
        await act("createHandoff", { id: key, text });
        T("");
        return;
      }
      if (chosen === "Manuell") {
        await act("import", { id: key, text, note: true });
        T("");
        return;
      }
      streamTo(key);
      const resp = await post("send", {
        query: runtime === "CEO Plus" ? query : "",
        text,
        id: key,
        runtime: chosen,
        persistent: chosen === "Codex" && thread === key,
        model: chosen === "Einfach" ? "" : model,
        effort,
        retry,
      });
      if (!resp.ok) {
        const err = await resp.json();
        throw Error(err.error);
      }
      setQuery("");
      if (!retry && read("draft." + slot, "").trim() === text) T("");
      await refresh();
      B(false);
      streamTo("");
      const reader = resp
        .body!.pipeThrough(new TextDecoderStream())
        .getReader();
      let buffer = "",
        done = false;
      while (true) {
        const result = await reader.read();
        if (result.done) break;
        const lines = (buffer + result.value).split("\n");
        buffer = lines.pop()!;
        for (const line of lines) {
          const part = JSON.parse(line);
          if (part.error) throw Error(part.error);
          if (part.done) done = true;
          else if (part.delta)
            follow.current &&
              document
                .getElementById("bottom")
                ?.scrollIntoView({ block: "end" });
        }
      }
      if (!done) throw Error("Stream unterbrochen");
    } finally {
      B(false);
      streamTo("");
      L("");
      await refresh();
    }
  }
  const match = (s: string) => s.toLowerCase().includes(q.toLowerCase());
  const selectProject = (
    <select
      aria-label="Projekt"
      value={project}
      onChange={(e) => J(e.target.value)}
    >
      <option value="">Kein Projekt</option>
      {d.projects.map((x: any) => (
        <option key={x.name}>{x.name}</option>
      ))}
    </select>
  );
  const mode = (
    <select
      aria-label="Modus"
      value={d.mode}
      onChange={(e) => act("mode", { mode: e.target.value })}
    >
      {modes.map((m) => (
        <option key={m}>{m}</option>
      ))}
    </select>
  );
  const openThread = (key: string) => {
    I(key);
    go(1);
  };
  const followPanel = (key?: string) => (
    <FollowPanel
      id={key}
      data={d}
      act={act}
      open={openThread}
      prepare={(x: any) => {
        const slot = "chat." + x.chat;
        T(
          [
            read("draft." + slot, ""),
            "Bearbeite den folgenden offenen Punkt aus Nachricht #" +
              x.message +
              ". Prüfe den bisherigen Stand und dokumentiere Ergebnis, Prüfungen und Hindernisse.\n" +
              x.item,
          ]
            .filter(Boolean)
            .join("\n"),
          slot,
        );
        openThread(x.chat);
        requestAnimationFrame(() =>
          document
            .querySelector<HTMLTextAreaElement>(".composer textarea")
            ?.focus(),
        );
      }}
    />
  );
  const plan =
    ["CEO Plus", "ChatGPT-Team"].includes(pick(draft)) && draft.trim()
      ? runtime === "ChatGPT-Team"
        ? graph(draft)
        : orchestrate(draft, runtime === "CEO Plus" && !!query.trim(), d)
      : [];
  const previous = findPrevious(
    d.chats,
    draft,
    page === 1 && c ? c.project : project,
    page === 1 && c ? c.agent : "CEO",
  );
  const composer = (
    <section
      className="composer"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        attach(e.dataTransfer.files[0]);
      }}
    >
      {previous && (
        <button onClick={() => openThread(previous)}>
          Gleiche Frage schon als hilfreich bewertet · Antwort prüfen
        </button>
      )}
      {runtime === "Auto" && calculate(draft) !== undefined && (
        <small>Lokale Rechnung · keine Modellanfrage</small>
      )}
      {runtime === "Codex" && page === 1 && c && (
        <label>
          <input
            type="checkbox"
            checked={thread === id}
            onChange={(e) => threadSet(e.target.checked ? id : "")}
          />{" "}
          Codex-Thread lokal speichern und fortsetzen (Klartext,
          schreibgeschützt). Zum Entfernen Chat löschen.
        </label>
      )}
      {runtime === "Einfach" && (
        <small>
          NEXUS · GPT über deinen Plan. Die Denkstufe ändert den Aufwand. Das
          Modell wird automatisch gewählt und die Nutzung kann dein Kontingent
          belasten.{" "}
          <a href="https://chatgpt.com/" target="_blank" rel="noreferrer">
            In ChatGPT selbst schreiben ↗
          </a>
        </small>
      )}
      {runtime === "Manuell" && (
        <small>
          Nur lokal speichern. Auftrag kopieren und in der offiziellen
          ChatGPT-App einfügen.{" "}
          <a href="https://chatgpt.com/" target="_blank" rel="noreferrer">
            ChatGPT öffnen ↗
          </a>
        </small>
      )}
      {runtime === "ChatGPT-Team" && (
        <small>
          Denkstufe direkt in ChatGPT wählen, falls verfügbar. Lokale
          Rollen-Chats ohne Modellaufruf. Kopiere die Aufträge in ChatGPT und
          übernimm die Antworten manuell. Dort gelten die normalen
          ChatGPT-Limits.
        </small>
      )}
      {["CEO Plus", "ChatGPT-Team"].includes(pick(draft)) && (
        <details>
          <summary>
            Arbeitsplan ·{" "}
            {plan.length
              ? runtime === "ChatGPT-Team"
                ? plan.length + 1 + " Übergaben"
                : plan.length + 1 + " Anfragen / Budget " + d.budget.calls
              : "Rollen automatisch oder per @Rolle"}
          </summary>
          <p>
            Eigene Aufteilung mit einer Zeile pro Rolle, z. B. @Software
            Architect: Entwurf und in der nächsten Zeile @Test Engineer:
            Grenzfälle
          </p>
          {plan.map(([role, task, ...deps]) => (
            <p key={role}>
              <b>
                {role} ·{" "}
                {runtime === "ChatGPT-Team"
                  ? "manuell"
                  : destination(role, draft)}
              </b>{" "}
              · {task}
              <small>
                {deps.length ? "Nach " + deps.join(", ") : "Direkt startbar"}
              </small>
            </p>
          ))}
          {!!plan.length && <p>CEO · Bericht und offene Aufgaben</p>}
        </details>
      )}
      <textarea
        aria-label="Auftrag"
        value={draft}
        placeholder={
          runtime === "Textprüfung"
            ? "Text mit Anforderungen und offenen Fragen einfügen …"
            : "Was soll ich für dich erledigen?"
        }
        onChange={(e) => T(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
            e.preventDefault();
            send();
          }
        }}
      />
      <div className="row">
        <label className="attach" title="Textdatei einfügen">
          <Paperclip />
          <input
            hidden
            type="file"
            accept=".txt,.md,.csv,.json"
            onChange={async (e) => {
              const f = e.target.files?.[0];
              e.target.value = "";
              await attach(f);
            }}
          />
        </label>
        <select
          aria-label="Runtime"
          value={runtime}
          onChange={(e) => {
            R(e.target.value);
            if (e.target.value === "Einfach") {
              U("");
              H("");
            }
          }}
        >
          {[
            "Auto",
            "Einfach",
            "GPT",
            "Codex",
            "CEO-Team",
            "CEO Plus",
            "ChatGPT-Team",
            "Textprüfung",
            "Manuell",
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        {runtime === "CEO Plus" && (
          <input
            maxLength={220}
            placeholder="Crossref-Suche (optional)"
            aria-label="Crossref-Suche"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        )}
        {runtime === "ChatGPT-Team" ? (
          page === 0 ? (
            selectProject
          ) : null
        ) : runtime === "Einfach" ? (
          <select
            aria-label="Denkstufe"
            value={effort}
            onChange={(e) => H(e.target.value)}
          >
            <option value="">Automatisch</option>
            {[
              ["low", "Gering"],
              ["medium", "Mittel"],
              ["high", "Hoch"],
            ]
              .filter(([key]) => models.some((m) => m.efforts.includes(key)))
              .map(([key, title]) => (
                <option key={key} value={key}>
                  {title}
                </option>
              ))}
          </select>
        ) : (
          <details className="tuning">
            <summary>
              <SlidersHorizontal /> Optionen
            </summary>
            <div className="row">
              {page === 0 ? selectProject : mode}
              {models.length > 0 && (
                <>
                  <select
                    value={model}
                    onChange={(e) => {
                      U(e.target.value);
                      H("");
                    }}
                  >
                    <option value="">Modell automatisch</option>
                    {models.map((x) => (
                      <option key={x.id} value={x.id}>
                        {x.name}
                      </option>
                    ))}
                  </select>
                  <select value={effort} onChange={(e) => H(e.target.value)}>
                    <option value="">Reasoning auto</option>
                    {(
                      models.find((x) => x.id === model) || models[0]
                    ).efforts.map((x: string) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </>
              )}
            </div>
          </details>
        )}
        <button
          className="primary send"
          aria-label={busy || (current && page === 1) ? "Stoppen" : "Senden"}
          onClick={() =>
            current && page === 1
              ? act("stop", { id })
              : busy
                ? api("stop", { id: streamId || id })
                : send()
          }
        >
          {busy || (current && page === 1) ? <Square /> : <ArrowUp />}
        </button>
      </div>
    </section>
  );
  const missions = d.missions,
    review = missions.filter((m: any) => m.status === "review");
  const audit = (
    <div>
      {d.events.map((e: any) => (
        <div className="line" key={e.n}>
          <small>{new Date(e.time).toLocaleString("de")}</small>
          {e.action} {e.detail}
        </div>
      ))}
      {!d.events.length && <p>Noch keine Ereignisse.</p>}
    </div>
  );
  function list(items: any[]) {
    return items.map((m) => (
      <details className="panel" key={m.id}>
        <summary>
          {m.text.slice(0, 65)} · {m.status}
        </summary>
        <p>
          {m.project} · {new Date(m.created).toLocaleString()}
        </p>
        {m.tasks.map((t: any) => (
          <details key={t.id}>
            <summary>
              {t.agent} · {t.title} · {t.status}
            </summary>
            Abhängig von {t.deps.join(", ") || "–"}
            <pre>{t.result}</pre>
          </details>
        ))}
        <pre>{m.report}</pre>
        <div className="row">
          {m.actions.map((action: string) => (
            <button
              key={action}
              onClick={() => act("task", { id: m.id, action })}
            >
              {
                (
                  {
                    approve: "Freigeben",
                    reject: "Ablehnen",
                    cancel: "Abbrechen",
                    pause: "Pausieren",
                    resume: "Fortsetzen",
                  } as any
                )[action]
              }
            </button>
          ))}
          <button onClick={() => download(m)}>Export</button>
        </div>
      </details>
    ));
  }
  const search = (
    <input
      placeholder="Suchen …"
      value={q}
      onChange={(e) => Q(e.target.value)}
    />
  );
  return (
    <div className={menu ? "open" : ""}>
      <aside>
        <div className="brand">
          <svg width="32" height="32" viewBox="0 0 32 32">
            <path
              fill="currentColor"
              d="M1 28V4h6l18 19V4h6v24h-7L7 10v18zm10 0V17l6 6v5zM21 4v11l-6-6V4z"
            />
          </svg>
          NEXUS
        </div>
        {page === 1 && (
          <div className="recent">
            <button onClick={() => chat()}>
              <Plus /> Neuer Chat
            </button>
            <button onClick={() => go(2)}>
              <Search /> Chats durchsuchen
            </button>
            {d.chats
              .filter((x: any) => !x.archived)
              .sort(
                (a: any, b: any) =>
                  Number(pins.includes(b.id)) - Number(pins.includes(a.id)),
              )
              .slice(0, 6)
              .map((x: any) => (
                <button
                  key={x.id}
                  aria-current={x.id === id}
                  onClick={() => {
                    I(x.id);
                    go(1);
                  }}
                >
                  {pins.includes(x.id) ? "★ " : ""}
                  {x.title}
                </button>
              ))}
          </div>
        )}
        <nav>
          <button style={{ order: 8 }} onClick={() => expand(!expert)}>
            {expert ? "Weniger anzeigen" : "Weitere Bereiche"}
          </button>
          {names.map((n, i) => {
            const Icon = icons[i];
            const rank = [1, 5, 15, 16, 4, 9, 12].indexOf(i);
            if (!expert && rank < 0 && page !== i && i !== 2) return null;
            return (
              <React.Fragment key={n}>
                <button
                  style={{ order: rank < 0 ? 9 : rank }}
                  className={page === i ? "active" : ""}
                  onClick={() => {
                    if (i === 1 && c?.agent !== "CEO") I("");
                    go(i);
                  }}
                >
                  <Icon />
                  {n}
                </button>
              </React.Fragment>
            );
          })}
        </nav>
        <button className="owner" onClick={() => go(14)}>
          <b>OW</b>
          <span>
            Owner<small>Personal Workspace</small>
          </span>
          <SlidersHorizontal />
        </button>
      </aside>
      <article>
        <header>
          <button aria-label="Menü" onClick={() => M(!menu)}>
            <PanelLeft />
          </button>
          <span>Workspace</span>
          <ChevronRight />
          {names[page]}
          <button
            className="find"
            onClick={() => {
              Q("");
              K(true);
            }}
          >
            <Search /> <kbd>Ctrl K</kbd>
          </button>
          <small className="online">
            <i />
            {d.demo ? "DEMO · Beispieldaten" : "Lokal online"}
          </small>
        </header>
        <main>
          {msg && (
            <button className="notice" onClick={() => E("")}>
              {msg}
              <X />
            </button>
          )}
          {d.limit && (
            <p>
              Nutzungslimit erreicht. Weitere Anfragen pausiert.{" "}
              <button onClick={() => go(8)}>Ressourcen prüfen</button>
            </p>
          )}
          {page === 0 ? (
            <>
              <div className="hero">
                <Wave />
                <h6>
                  <Orbit /> EXECUTIVE OFFICE
                </h6>
                <h1>Command Center</h1>
                <p>Sprich mit deinem CEO oder starte eine lokale Prüfung.</p>
              </div>
              {composer}
              <Sources insert={(text: string) => T(draft + "\n" + text)} />
              <div className="shortcuts row">
                {[
                  [4, ScanLine, "Text prüfen"],
                  [1, MessageSquareText, "Neuer Chat"],
                  [5, Folder, "Projekt öffnen"],
                  [
                    13,
                    Plug,
                    auth.connected ? "Konto verwalten" : "ChatGPT verbinden",
                  ],
                ].map(([n, Icon, label]: any) => (
                  <button
                    key={n}
                    onClick={() => (n === 1 ? chat("CEO") : go(n))}
                  >
                    <Icon />
                    {label}
                  </button>
                ))}
              </div>
              <div className="section">
                <h2>Übersicht</h2>
                {mode}
              </div>
              <div className="metrics">
                {[
                  [
                    Activity,
                    "Aktive Missionen",
                    [...missions, ...d.runs].filter(
                      (m: any) => m.status === "running",
                    ).length,
                    4,
                  ],
                  [
                    Users,
                    "Aktive Worker",
                    [
                      ...missions,
                      ...d.runs.map((r: any) => ({ tasks: r.steps })),
                    ]
                      .flatMap((m: any) => m.tasks)
                      .filter((t: any) => t.status === "running").length,
                    3,
                  ],
                  [Clock3, "Freigaben", review.length, 11],
                  [Folder, "Projekte", d.projects.length, 5],
                ].map(([Icon, label, n, target]: any) => (
                  <button key={label} onClick={() => go(target)}>
                    <Icon />
                    <span>{label}</span>
                    <strong>{n}</strong>
                  </button>
                ))}
              </div>
              <div className="section">
                <h2>Letzte Aktivitäten</h2>
                <button onClick={() => go(11)}>
                  Alle anzeigen <ArrowUpRight />
                </button>
              </div>
              {d.events.length ? (
                d.events.slice(0, 4).map((e: any) => (
                  <div className="line" key={e.n}>
                    <CircleDot />
                    {e.action} {e.detail}
                    <small>{new Date(e.time).toLocaleString("de")}</small>
                  </div>
                ))
              ) : (
                <div className="line">
                  <Cpu />
                  <div>
                    Lokaler Arbeitsbereich bereit
                    <small>Erste Schritte und verfügbare Verbindungen</small>
                  </div>
                  <button onClick={() => go(13)}>
                    Einrichten <ChevronRight />
                  </button>
                </div>
              )}
            </>
          ) : (
            <h1>{names[page]}</h1>
          )}
          {page === 1 && (
            <>
              {c ? (
                <>
                  <button onClick={() => inspectSet(!inspect)}>
                    Auftrag & Agenten
                  </button>
                  {inspect && (
                    <div className="inspector">
                      <button onClick={() => inspectSet(false)}>
                        Schließen
                      </button>
                      <Live data={d} open={openThread} id={id} />
                    </div>
                  )}
                  <h2>{c.title}</h2>
                  <Library chat={id} />
                  <Handoff id={id} open={openThread} act={act} data={d} />
                  {followPanel(id)}
                  <div className="row">
                    <select
                      value={c.agent}
                      onChange={(e) =>
                        act("edit", {
                          id,
                          title: c.title,
                          project: c.project,
                          agent: e.target.value,
                        })
                      }
                    >
                      <option value="">Direkt</option>
                      {d.agents.map((a: any) => (
                        <option key={a.name}>{a.name}</option>
                      ))}
                    </select>
                    <select
                      value={c.project}
                      onChange={(e) =>
                        act("edit", {
                          id,
                          title: c.title,
                          agent: c.agent,
                          project: e.target.value,
                        })
                      }
                    >
                      <option value="">Kein Projekt</option>
                      {d.projects.map((a: any) => (
                        <option key={a.name}>{a.name}</option>
                      ))}
                    </select>
                    <button onClick={() => download(c)}>Export</button>
                    <button
                      onClick={async () => I(await act("branch", { id }))}
                    >
                      Verzweigen
                    </button>
                    <button
                      onClick={() => {
                        const text = prompt("Externes Ergebnis einfügen");
                        if (text)
                          act("import", {
                            id,
                            text,
                            ref: prompt("Chat-Referenz"),
                          });
                      }}
                    >
                      Import
                    </button>
                    <a
                      target="_blank"
                      rel="noreferrer"
                      href="https://chatgpt.com/"
                    >
                      ChatGPT ↗
                    </a>
                  </div>
                  {c.messages.map((m: any) => (
                    <div className={"message " + m.role} key={m.n}>
                      <small>{m.source}</small>
                      <Markdown remarkPlugins={[gfm]} skipHtml>
                        {m.content}
                      </Markdown>
                      <button
                        onClick={() => navigator.clipboard.writeText(m.content)}
                      >
                        Kopieren
                      </button>
                      <button
                        onClick={() => {
                          T(m.content, "mission");
                          J(c.project);
                          go(4);
                        }}
                      >
                        Prüfen
                      </button>
                      <button
                        onClick={async () => {
                          await company("memory", {
                            content: m.content,
                            source: "Chat " + c.id,
                            project: c.project,
                          });
                          go(9);
                        }}
                      >
                        Merken
                      </button>
                      {m.role === "user" && (
                        <button
                          onClick={() => {
                            T(m.content);
                            document
                              .querySelector<HTMLTextAreaElement>(
                                ".composer textarea",
                              )
                              ?.focus();
                          }}
                        >
                          Als Entwurf
                        </button>
                      )}
                      {m.role === "assistant" &&
                        [1, -1].map((rating) => (
                          <button
                            key={rating}
                            onClick={() => act("rate", { id, n: m.n, rating })}
                          >
                            {m.rating === rating ? "✓ " : ""}
                            {rating === 1 ? "Hilfreich" : "Fehlerhaft"}
                          </button>
                        ))}
                    </div>
                  ))}
                  {c.messages.at(-1)?.source === "Owner" &&
                    !busy &&
                    !current &&
                    !d.runs.some(
                      (r: any) =>
                        r.chat === id &&
                        r.request.message === c.messages.at(-1)?.n,
                    ) &&
                    runtime !== "Manuell" &&
                    runtime !== "Textprüfung" && (
                      <button onClick={() => send(true)}>Erneut senden</button>
                    )}
                </>
              ) : (
                <p>CEO · Neue Unterhaltung</p>
              )}
              {current && (
                <button onClick={() => go(4)}>Läuft · Auftrag ansehen</button>
              )}
              {recovered && streamId !== id && (
                <pre>{recovered.output || recovered.status}</pre>
              )}
              {!current &&
                d.runs.some(
                  (r: any) =>
                    r.chat === id &&
                    r.request.message === c?.messages.at(-1)?.n,
                ) && (
                  <button onClick={() => go(4)}>
                    Auftrag prüfen und fortsetzen
                  </button>
                )}
              {busy && streamId === id && (
                <pre>{live || "Anfrage läuft …"}</pre>
              )}
              {composer}
              <Sources insert={(text: string) => T(draft + "\n" + text)} />
              <div id="bottom" />
              <p>
                Manuell speichert den Auftrag lokal zum Kopieren. Codex arbeitet
                hier im Textmodus.
              </p>
            </>
          )}
          {[9, 15, 16].includes(page) && (
            <Library
              open={(key) =>
                d.chats.some((x: any) => x.id === key)
                  ? openThread(key)
                  : E("Ursprungschat gelöscht")
              }
            />
          )}
          {page === 15 && <Atlas act={act} data={d} />}
          {page === 16 && (
            <>
              <p>
                Archivziel ·{" "}
                {c
                  ? c.title + " / " + (c.project || "Privat")
                  : project || "Privat"}
              </p>
              <Studio />
              {!d.demo && <LocalCanvas api={api} />}
              <Tools initial={c?.messages.at(-1)?.content || ""} />
            </>
          )}
          {page === 2 && (
            <>
              <Cabinet data={d} act={act} open={openThread} />
              <div className="row">
                <button
                  className={!folder ? "primary" : ""}
                  onClick={() => setFolder("")}
                >
                  Alle
                </button>
                {Object.entries(groups).map(([name, ids]) => (
                  <button
                    key={name}
                    className={folder === name ? "primary" : ""}
                    onClick={() => setFolder(name)}
                  >
                    <Folder size={15} /> {name} · {ids.size}
                  </button>
                ))}
                <select
                  aria-label="Agentenbereich"
                  value={who}
                  onChange={(e) => setWho(e.target.value)}
                >
                  <option value="">Alle Agenten</option>
                  {d.agents.map((x: any) => (
                    <option key={x.name}>{x.name}</option>
                  ))}
                </select>
              </div>
              <p>
                Lokale Ordner nach Nutzung. Gemischte Chats können mehrfach
                erscheinen. Keine Synchronisation mit den Apps von OpenAI.
              </p>
              <div className="row">
                {search}
                <select
                  aria-label="Sortieren"
                  value={sort}
                  onChange={(e) => order(e.target.value)}
                >
                  {["Datum", "Titel", "Projekt"].map((v) => (
                    <option key={v}>{v}</option>
                  ))}
                </select>
                <button onClick={() => W(!arch)}>
                  {arch ? "Aktive Chats" : "Archiv"}
                </button>
                <button className="primary" onClick={() => chat()}>
                  <Plus />
                  Neuer Chat
                </button>
              </div>
              {d.chats
                .filter(
                  (x: any) =>
                    (!folder || groups[folder].has(x.id)) &&
                    (!who || x.agent === who) &&
                    !!x.archived === arch &&
                    match(
                      [
                        x.title,
                        x.project,
                        x.agent,
                        JSON.stringify(x.messages),
                      ].join(" "),
                    ),
                )
                .sort(
                  (a: any, b: any) =>
                    Number(pins.includes(b.id)) - Number(pins.includes(a.id)) ||
                    (sort === "Titel"
                      ? a.title.localeCompare(b.title)
                      : sort === "Projekt"
                        ? a.project.localeCompare(b.project)
                        : b.updated - a.updated),
                )
                .map((x: any) => (
                  <div className="line row" key={x.id}>
                    <small>
                      {x.project || "Privat"} · {x.agent || "Direkt"} ·{" "}
                      {new Date(x.updated).toLocaleDateString("de")}
                    </small>
                    <button
                      onClick={() =>
                        pin(
                          pins.includes(x.id)
                            ? pins.filter((k) => k !== x.id)
                            : [x.id, ...pins],
                        )
                      }
                    >
                      {pins.includes(x.id) ? "★ Lösen" : "☆ Anheften"}
                    </button>
                    <button
                      onClick={() => {
                        I(x.id);
                        go(1);
                      }}
                    >
                      {x.title}
                    </button>
                    <button
                      onClick={() => {
                        const title = prompt("Titel", x.title);
                        if (title)
                          act("edit", {
                            id: x.id,
                            agent: x.agent,
                            project: x.project,
                            title,
                          });
                      }}
                    >
                      Umbenennen
                    </button>
                    <button onClick={() => act("archive", { id: x.id })}>
                      {arch ? "Aktivieren" : "Archivieren"}
                    </button>
                    <button
                      onClick={() =>
                        confirm("Chat löschen?") &&
                        act("delete", { id: x.id }).then(() => {
                          if (id === x.id) I("");
                          T("", "chat." + x.id);
                          pin(pins.filter((k) => k !== x.id));
                          save("scroll.1." + x.id, "");
                        })
                      }
                    >
                      Löschen
                    </button>
                  </div>
                ))}
            </>
          )}
          {page === 9 && (
            <Journal
              data={d}
              open={openThread}
              search={(query: string, project: string) =>
                api("journal", { query, project })
              }
            />
          )}
          {[3, 5, 6, 9].includes(page) && (
            <Company page={names[page]} data={d} act={company} chat={chat} />
          )}
          {page === 4 && (
            <>
              <Live data={d} open={openThread} />
              {followPanel()}
              <button onClick={() => chat("CEO")}>
                <Plus /> Neuer Chat
              </button>
              <button
                onClick={() => {
                  R("CEO-Team");
                  chat("CEO");
                }}
              >
                Neue CEO-Mission
              </button>
              <RunPanel
                runs={d.runs}
                disabled={!!d.limit || busy}
                open={(key: string) => {
                  I(key);
                  go(1);
                }}
                stop={(id: string) => act("stop", { id })}
                resume={async (r: any) => {
                  if (
                    !confirm("Nur offene Schritte mit dem Plan erneut starten?")
                  )
                    return;
                  const promise = api("resume", { resume: r.id });
                  try {
                    await promise;
                  } finally {
                    await refresh();
                  }
                }}
              />
              <h2>Lokale Textprüfung</h2>
              <p>
                Zwei parallele Analysen, Zusammenführung und Qualitätsprüfung.
                Anweisungen im Text werden nicht ausgeführt.
              </p>
              <textarea
                value={draft}
                onChange={(e) => T(e.target.value)}
                placeholder="Anforderungen, Notizen oder Fragen …"
              />
              <div className="row">
                {selectProject}
                <button
                  className="primary"
                  onClick={async () => {
                    await act("create", { text: draft, project });
                    T("");
                  }}
                >
                  Prüfung starten
                </button>
              </div>
              <h2>Missionen</h2>
              {list(missions)}
            </>
          )}
          {page === 7 && (
            <>
              <Lab data={d} act={act} models={models} />
              <p>
                Auto bevorzugt Modelle mit passender Reasoning-Stufe.
                Komplexität und Modus bestimmen die bevorzugte Reasoning-Stufe.
                Repository-Begriffe aktivieren Codex.
              </p>
              {models.length ? (
                models.map((x) => (
                  <div className="line" key={x.id}>
                    {x.name} · {x.id} · {x.efforts.join(", ") || "Standard"}
                  </div>
                ))
              ) : (
                <button onClick={() => go(13)}>
                  Konto für Modellkatalog verbinden
                </button>
              )}
            </>
          )}
          {page === 8 && (
            <>
              {mode}
              <form
                className="panel"
                key={JSON.stringify(d.budget)}
                onSubmit={async (e) => {
                  e.preventDefault();
                  const form = new FormData(e.currentTarget);
                  await act(
                    "budget",
                    Object.fromEntries(
                      Array.from(form.entries(), ([key, val]) => [
                        key,
                        Number(val),
                      ]),
                    ),
                  );
                  E("Grenzen gespeichert");
                }}
              >
                <h2>Auftragsgrenzen</h2>
                <p>
                  Aufrufe zählen inklusive Wiederholungen. Die Zeitgrenze gilt
                  pro Start.
                </p>
                <div className="row">
                  {Object.entries({
                    calls: "Aufrufe",
                    parallel: "Gleichzeitig",
                    minutes: "Minuten",
                  }).map(([field, label]) => (
                    <label key={field}>
                      {label}{" "}
                      <input
                        style={{ width: 78 }}
                        name={field}
                        type="number"
                        required
                        min={1}
                        max={
                          field === "calls" ? 20 : field === "parallel" ? 2 : 60
                        }
                        defaultValue={d.budget[field]}
                      />
                    </label>
                  ))}
                  <button disabled={d.busy}>Speichern</button>
                </div>
              </form>
              <p>
                {d.runs
                  .flatMap((r: any) => r.steps)
                  .reduce((sum: number, s: any) => sum + s.attempts, 0)}{" "}
                gestartete KI-Schritte ·{" "}
                {
                  d.runs
                    .flatMap((r: any) => r.steps)
                    .filter((s: any) => s.status === "running").length
                }{" "}
                aktiv
              </p>
              <p>
                Kontingent unbekannt · Keine zusätzlichen Credits angefordert
              </p>
              <a
                href="https://chatgpt.com/settings/usage"
                target="_blank"
                rel="noreferrer"
              >
                Offizielle Nutzung ↗
              </a>
              <button
                onClick={() => {
                  const val = prompt(
                    "Verbleibendes Kontingent in % laut Anbieter",
                  );
                  if (val?.trim()) act("observation", { value: Number(val) });
                }}
              >
                Messpunkt hinzufügen
              </button>
              {d.limit && (
                <button onClick={() => act("reset")}>
                  Verfügbarkeit geprüft · Entsperren
                </button>
              )}
              {audit}
            </>
          )}
          {page === 11 && (
            <>
              <h2>Offene Freigaben · {review.length}</h2>
              {list(review)}
              <h2>Protokoll</h2>
              {audit}
            </>
          )}
          {page === 10 &&
            (d.demo ? (
              <p>Projektzugriff im lokalen Betrieb verfügbar.</p>
            ) : (
              <Workspace act={api} model={model} effort={effort} />
            ))}
          {page === 12 && <FlowPanel data={d} act={act} />}
          {page === 12 && (
            <section className="panel">
              <h2>Teambericht automatisch prüfen</h2>
              <p>
                Nach dem ersten erfolgreichen Teamdurchlauf startet die lokale
                Textprüfung für die ersten 10.000 Zeichen. Ergebnisse findest du
                in Mission Control.
              </p>
              <button
                onClick={() =>
                  act("policy", { key: "auditTeam", value: !d.auditTeam })
                }
              >
                {d.auditTeam ? "Deaktivieren" : "Aktivieren"}
              </button>
            </section>
          )}
          {page === 13 && (
            <>
              <h2>Willkommen bei NEXUS</h2>
              <p>
                Lokale Textprüfungen, Projekte und Wissen sind sofort verfügbar.
                Für GPT und Codex ist eine separate Planfreigabe erforderlich.
                Deaktiviere zusätzliche Credits in ChatGPT vor der ersten
                Anfrage.
              </p>
              <section className="panel">
                <h2>{auth.detail || "Kontozugriff inaktiv"}</h2>
                {!auth.signedIn && auth.accounts?.length > 0 && (
                  <>
                    <select
                      aria-label="Registrierung"
                      value={account}
                      onChange={(e) => choose(e.target.value)}
                    >
                      {auth.accounts.map((name: string) => (
                        <option key={name}>{name}</option>
                      ))}
                      <option value="new">Weiteres Konto registrieren</option>
                    </select>
                    <p>
                      Lokale Daten bleiben beim Wechsel erhalten. Verläufe vor
                      dem Senden prüfen.
                    </p>
                  </>
                )}
                <div className="row">
                  <button
                    className="primary"
                    onClick={async () => {
                      const tab = window.open("about:blank", "_blank");
                      if (!tab)
                        throw Error("Bitte das Anmeldefenster zulassen");
                      tab.opener = null;
                      try {
                        const { url } = await api("login", {
                          account: account || undefined,
                        });
                        tab.location.replace(url);
                      } catch (e) {
                        tab.close();
                        throw e;
                      }
                    }}
                  >
                    Continue with ChatGPT
                  </button>
                  <button onClick={status}>Status aktualisieren</button>
                  {auth.signedIn && (
                    <button
                      onClick={async () => {
                        E((await api("logout")).detail);
                        await status();
                      }}
                    >
                      Abmelden
                    </button>
                  )}
                </div>
                <p>
                  Nach der Anmeldung hierher zurückkehren und den Status
                  aktualisieren.
                </p>
              </section>
              <section className="panel">
                <button onClick={async () => V((await api("probe")).detail)}>
                  Codex prüfen
                </button>
                <p>{probe || "Optional · Lokale Codex CLI erforderlich"}</p>
              </section>
              <p>
                GitHub ist unter Projects öffentlich lesbar. Notion, Drive und
                Calendar sind nicht verbunden.
              </p>
              <button
                onClick={() => {
                  T(
                    "Das Projekt muss lokal starten.\n- [ ] Start testen\nWelche Risiken bleiben?",
                    "mission",
                  );
                  go(4);
                }}
              >
                Lokalen Testauftrag vorbereiten
              </button>
            </>
          )}
          {page === 14 && (
            <>
              <h2>Owner · NEXUS 0.3.0</h2>
              <p>Lokaler Einzelplatzbetrieb · Advisor · SQLite</p>
              {mode}
              <button
                onClick={async () => {
                  await act("backup");
                  E("Backup im NEXUS-Datenordner gespeichert");
                }}
              >
                Backup erstellen
              </button>
              <p>
                Gespräche und Wissen werden lokal unverschlüsselt gespeichert.
                Entwürfe und Anzeigeoptionen bleiben in diesem Browser. Keine
                Geheimnisse einfügen.
              </p>
              <button onClick={() => go(13)}>Verbindungen verwalten</button>
            </>
          )}
        </main>
      </article>
      {palette && (
        <div className="overlay" onClick={() => K(false)}>
          <div className="panel" onClick={(e) => e.stopPropagation()}>
            <input
              autoFocus
              placeholder="Bereich oder Agent suchen"
              value={q}
              onChange={(e) => Q(e.target.value)}
            />
            {names.map(
              (x, i) =>
                match(x) && (
                  <button key={x} onClick={() => go(i)}>
                    {x}
                  </button>
                ),
            )}
            {d.agents
              .filter((x: any) => match(x.name))
              .map((x: any) => (
                <button key={x.name} onClick={() => chat(x.name)}>
                  Chat · {x.name}
                </button>
              ))}
          </div>
        </div>
      )}
    </div>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
