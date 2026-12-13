import { spawn } from "node:child_process";
import { createInterface } from "node:readline";
import { existsSync, mkdtempSync, mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { createHash, randomUUID } from "node:crypto";
import { readFileSync, writeFileSync, renameSync } from "node:fs";
import { tmpdir, homedir } from "node:os";
import { once } from "node:events";

const provider = "openai_chatgpt_plan";
const settings = [
  'model_provider="openai_chatgpt_plan"',
  ...[
    'name="ChatGPT plan"',
    'base_url="https://api.openai.com/v1"',
    'env_key="ACCESS_TOKEN"',
    'wire_api="responses"',
    "requires_openai_auth=false",
    "supports_websockets=false",
    "request_max_retries=0",
    "stream_max_retries=0",
  ].map((x) => "model_providers." + provider + "." + x),
  'sandbox_mode="read-only"',
  'approval_policy="never"',
  'web_search="disabled"',
  'shell_environment_policy.inherit="none"',
  'history.persistence="none"',
  ...[
    "shell_tool",
    "shell_snapshot",
    "unified_exec",
    "plugins",
    "multi_agent",
    "multi_agent_v2",
    "apps",
  ].map((x) => "features." + x + "=false"),
];

function launch(root: string, cwd: string, token?: string) {
  const env: NodeJS.ProcessEnv = {
    HOME: root,
    USERPROFILE: root,
    CODEX_HOME: join(root, "config"),
  };
  for (const k of [
    "PATH",
    "SystemRoot",
    "TEMP",
    "TMP",
    "WINDIR",
    "PATHEXT",
    "COMSPEC",
  ]) {
    if (process.env[k]) env[k] = process.env[k];
  }
  if (token) env.ACCESS_TOKEN = token;
  const npm = join(
    process.env.APPDATA || root,
    "npm",
    "node_modules",
    "@openai",
    "codex",
    "bin",
    "codex.js",
  );
  const js = process.platform === "win32" && existsSync(npm);
  return spawn(
    js ? process.execPath : "codex",
    [
      ...(js ? [npm] : []),
      "app-server",
      "--listen",
      "stdio://",
      ...settings.flatMap((x) => ["-c", x]),
    ],
    { cwd, env, windowsHide: true, stdio: ["pipe", "pipe", "ignore"] },
  );
}

export function checkTurn(turn: any) {
  if (turn.status === "completed" && !turn.error) return;
  const info = turn.error?.codexErrorInfo;
  if (
    /LimitExceeded|BudgetExceeded|"httpStatusCode":429/.test(
      JSON.stringify(info) || "",
    )
  ) {
    throw Object.assign(
      new Error("429 · Codex-Limit erreicht. Später erneut freigeben."),
      { status: 429 },
    );
  }
  if (info === "modelNotFound") throw Error("Modell nicht verfügbar.");
  if (info === "unauthorized") throw Error("Bitte ChatGPT-Anmeldung prüfen.");
  throw Error(
    turn.status === "interrupted"
      ? "Codex unterbrochen."
      : "Codex-Auftrag fehlgeschlagen.",
  );
}

const activeThreads = new Set<string>();
function threadDirectory(chatId: string) {
  if (typeof chatId !== "string" || !/^[-a-zA-Z0-9_]{1,100}$/.test(chatId))
    throw Error("Chat-ID fehlt.");
  const data =
    process.env.NEXUS_DATA_DIR ||
    (process.platform === "win32"
      ? join(
          process.env.LOCALAPPDATA || join(homedir(), "AppData", "Local"),
          "NEXUS",
        )
      : join(
          process.env.XDG_DATA_HOME || join(homedir(), ".local", "share"),
          "nexus",
        ));
  return join(data, "forge", createHash("sha256").update(chatId).digest("hex"));
}
export function clearCodexThread(chatId: string) {
  if (activeThreads.has(chatId)) throw Error("Codex-Thread läuft noch.");
  rmSync(threadDirectory(chatId), { recursive: true, force: true });
}
export function threadRequest(
  cwd: string,
  model: string,
  persist: boolean,
  prior?: string,
) {
  if (prior && (!persist || !/^[-a-zA-Z0-9_]{1,160}$/.test(prior)))
    throw Error("Lokale Codex-Thread-ID ungültig.");
  return {
    method: prior ? "thread/resume" : "thread/start",
    params: {
      cwd,
      model,
      modelProvider: provider,
      approvalPolicy: "never",
      sandbox: "read-only",
      developerInstructions:
        "Nur Textanalyse. Keine Werkzeuge oder Dateioperationen.",
      ...(prior
        ? { threadId: prior, excludeTurns: true }
        : { ephemeral: !persist }),
    },
  };
}
async function session(
  action: string,
  p: any,
  delta: (s: string) => void,
  signal: AbortSignal,
  token?: string,
  name = "NEXUS",
) {
  signal.throwIfAborted();
  const persist = action === "run" && p.persistent === true;
  const root = persist
    ? threadDirectory(p.chatId)
    : mkdtempSync(join(tmpdir(), "nexus-codex-"));
  const marker = join(root, "thread.json");
  const saved =
    persist && existsSync(marker)
      ? JSON.parse(readFileSync(marker, "utf8"))
      : undefined;
  if (saved && (!saved.id || saved.account !== p.account))
    throw Error(
      "Codex-Thread gehört zu einem anderen Konto. Neuen Chat starten.",
    );

  const cwd = join(root, "work");
  mkdirSync(cwd, { recursive: true, mode: 0o700 });
  mkdirSync(join(root, "config"), { recursive: true, mode: 0o700 });
  const proc = launch(root, cwd, token);
  const closed = once(proc, "close").catch(() => {});
  const reader = createInterface({ input: proc.stdout });
  let id = 0,
    threadId = "",
    turnId = "",
    text = false;
  const pending = new Map<
    number,
    ReturnType<typeof Promise.withResolvers<any>>
  >();
  const final = Promise.withResolvers<any>();
  final.promise.catch(() => {});
  let failure: Error | undefined;
  function fail(e: Error) {
    failure ??= e;
    for (const q of pending.values()) q.reject(e);
    final.reject(e);
  }
  function send(obj: any) {
    proc.stdin.write(JSON.stringify(obj) + "\n");
  }
  function rpc(method: string, params: any) {
    if (failure) return Promise.reject(failure);
    const q = Promise.withResolvers<any>();
    pending.set(++id, q);
    send({ id, method, params });
    return q.promise;
  }
  proc.on("error", () =>
    fail(Error("Codex CLI fehlt oder konnte nicht starten.")),
  );
  proc.stdin.on("error", () => fail(Error("Codex-Datenkanal geschlossen.")));
  proc.on("close", () =>
    fail(Error("Codex-Prozess beendet. CLI-Version prüfen.")),
  );
  reader.on("line", (line) => {
    if (failure) return;
    try {
      const m = JSON.parse(line);
      if (m.method && m.id != null) {
        send({ id: m.id, error: { code: -32601, message: "Not authorized" } });
        fail(Error("Codex-Werkzeugfreigabe verweigert."));
      } else if (m.id != null) {
        const q = pending.get(m.id);
        pending.delete(m.id);
        if (m.error)
          q?.reject(
            Error("Codex-RPC fehlgeschlagen. CLI und Berechtigung prüfen."),
          );
        else q?.resolve(m.result);
      } else if (threadId && m.params?.threadId === threadId) {
        if (
          m.method === "item/agentMessage/delta" &&
          (!turnId || turnId === m.params.turnId)
        ) {
          text ||= !!m.params.delta.trim();
          delta(m.params.delta);
        }
        if (m.method === "turn/completed") final.resolve(m.params.turn);
      }
    } catch {
      fail(Error("Ungültige Codex-Antwort."));
    }
  });
  const stop = () => {
    if (turnId && !failure)
      send({
        id: ++id,
        method: "turn/interrupt",
        params: { threadId, turnId },
      });
    fail(
      Error(
        signal.aborted ? "Codex abgebrochen." : "Codex-Zeitlimit erreicht.",
      ),
    );
  };
  signal.addEventListener("abort", stop, { once: true });
  const timeout = setTimeout(stop, action === "run" ? 300000 : 15000);
  try {
    await rpc("initialize", {
      clientInfo: { name, title: "NEXUS", version: "0.1.0" },
      capabilities: null,
    });
    send({ method: "initialized", params: {} });
    const models: { id: string; efforts: string[] }[] = [];
    let cursor = null;
    do {
      const page = await rpc("model/list", { cursor, includeHidden: false });
      for (const m of page.data)
        if (!m.hidden) {
          const model = {
            id: m.model,
            efforts: m.supportedReasoningEfforts.map(
              (x: any) => x.reasoningEffort,
            ),
          };
          if (m.isDefault) models.unshift(model);
          else models.push(model);
        }
      cursor = page.nextCursor;
    } while (cursor);
    if (action === "models") return models;
    const model = p.model ? models.find((m) => m.id === p.model) : models[0];
    if (!model || (p.effort && !model.efforts.includes(p.effort)))
      throw Error("Ungültiges Codex-Modell oder Reasoning.");
    const request = threadRequest(cwd, model.id, persist, saved?.id);
    const start = await rpc(request.method, request.params);
    if (saved && start.thread.id !== saved.id)
      throw Error("Falscher Codex-Thread.");
    if (persist && start.thread.ephemeral !== false)
      throw Error("Persistenz durch Codex nicht bestätigt.");
    if (
      start.modelProvider !== provider ||
      start.model !== model.id ||
      start.sandbox.type !== "readOnly" ||
      start.sandbox.networkAccess !== false ||
      start.approvalPolicy !== "never"
    )
      throw Error("Codex-Sicherheitsprofil abgelehnt.");
    if (action === "probe")
      return {
        provider: start.modelProvider,
        sandbox: start.sandbox,
        catalog: models,
      };
    threadId = start.thread.id;
    const response = await rpc("turn/start", {
      threadId,
      effort: p.effort || undefined,
      input: [
        {
          type: "text",
          text: JSON.stringify(
            saved ? [p.messages[0], p.messages.at(-1)] : p.messages,
          ),
          text_elements: [],
        },
      ],
    });
    turnId = response.turn.id;
    const turn = await final.promise;
    if (turn.id !== turnId) throw Error("Codex-Auftrag stimmt nicht überein.");
    checkTurn(turn);
    if (!text) throw Error("Leere Codex-Antwort.");
    if (persist && !saved) {
      const temp = marker + "." + randomUUID();
      writeFileSync(
        temp,
        JSON.stringify({ id: threadId, account: p.account }),
        { flag: "wx", mode: 0o600 },
      );
      renameSync(temp, marker);
    }
    return {
      threadId,
      turnId,
      model: model.id,
      durationMs: turn.durationMs,
      resumed: !!saved,
    };
  } finally {
    signal.removeEventListener("abort", stop);
    clearTimeout(timeout);
    reader.close();
    proc.stdin.end();
    const kill = setTimeout(() => proc.kill("SIGKILL"), 1000);
    await closed;
    clearTimeout(kill);
    if (!persist) rmSync(root, { recursive: true, force: true, maxRetries: 3 });
  }
}

export async function codex(
  action: string,
  p: any,
  delta: (s: string) => void,
  signal: AbortSignal,
): Promise<any> {
  if (action === "models" || action === "probe")
    return session(action, p, delta, signal);
  const { gpt, planToken, agentName, sessionSignal } = await import("./gpt.ts");
  if (action === "login" || action === "logout")
    return gpt(action, p, delta, signal);
  if (action === "status") {
    try {
      const models = await session(
        "models",
        {},
        delta,
        signal,
        undefined,
        agentName,
      );
      if (!Array.isArray(models)) throw Error("Katalog ungültig.");
      const state = await gpt("status", {}, delta, signal);
      return {
        connected: state.connected,
        detail:
          "Codex bereit · " +
          models.length +
          " Katalogmodelle (Zugriff ungeprüft) · Nur Text · " +
          state.detail,
      };
    } catch (e) {
      return { connected: false, detail: (e as Error).message };
    }
  }
  if (action !== "run") throw Error("Unbekannte Codex-Aktion.");
  const scoped = AbortSignal.any([signal, sessionSignal()]);
  const persistent = p.persistent === true;
  if (persistent) {
    threadDirectory(p.chatId);
    if (activeThreads.has(p.chatId)) throw Error("Codex-Thread bereits aktiv.");
    activeThreads.add(p.chatId);
  }
  try {
    const token = await planToken();
    if (!token) throw Error("ChatGPT-Anmeldung erforderlich.");
    const account = persistent
      ? (await gpt("status", {}, delta, scoped)).account
      : undefined;
    if (persistent && !account) throw Error("Konto nicht verfügbar.");
    return await session(
      action,
      { ...p, account },
      delta,
      scoped,
      token,
      agentName,
    );
  } finally {
    if (persistent) activeThreads.delete(p.chatId);
  }
}
