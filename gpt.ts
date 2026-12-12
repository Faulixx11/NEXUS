import {
  createPublicKey,
  verify,
  randomBytes,
  randomUUID,
  createHash,
} from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  writeFileSync,
  renameSync,
} from "node:fs";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { join } from "node:path";
import { execFileSync } from "node:child_process";
import { once } from "node:events";

export const agentName = "NEXUS";
const issuer = "https://auth.openai.com",
  resource = "https://api.openai.com/v1";
const initial = "dynamic_agent_client",
  plan = "chatgpt.tokens.use.direct";
const scope = "openid profile email offline_access resource.invoke " + plan;
const random = () => randomBytes(32).toString("base64url");
type Grant = {
  access: string;
  refresh: string;
  expires: number;
  scopes: string[];
};
type Account = { client: string; sub: string; label: string; grant?: Grant };
type Vault = { host: string; active?: string; accounts: Account[] };
let vault: Vault | undefined;
const dir = join(homedir(), ".nexus-auth"),
  file = join(
    dir,
    process.platform === "win32" ? "profiles.dpapi" : "profiles.json",
  );
function protect(input: string, encrypt: boolean) {
  if (process.platform !== "win32") return input;
  // Only an invariant command enters argv. DPAPI uses the signed-in Windows user.
  const ps = join(
    process.env.SystemRoot || "C:\\Windows",
    "System32",
    "WindowsPowerShell",
    "v1.0",
    "powershell.exe",
  );
  const operation = encrypt ? "Protect" : "Unprotect";
  const script =
    '$ErrorActionPreference="Stop"; Add-Type -AssemblyName System.Security; $b=[Convert]::FromBase64String(([Console]::In).ReadToEnd()); [Convert]::ToBase64String([Security.Cryptography.ProtectedData]::' +
    operation +
    "($b,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser))";
  try {
    const out = execFileSync(
      ps,
      ["-NoProfile", "-NonInteractive", "-Command", script],
      {
        input: encrypt ? Buffer.from(input).toString("base64") : input,
        encoding: "utf8",
        windowsHide: true,
        stdio: ["pipe", "pipe", "ignore"],
      },
    ).trim();
    return encrypt ? out : Buffer.from(out, "base64").toString();
  } catch {
    throw Error("Windows-Datenschutz (DPAPI) nicht verfügbar");
  }
}
function save(v: Vault) {
  mkdirSync(dir, { mode: 0o700, recursive: true });
  const tmp = file + "." + random();
  writeFileSync(tmp, protect(JSON.stringify(v), true), {
    mode: 0o600,
    flag: "wx",
  });
  renameSync(tmp, file);
  vault = v;
}
function profiles(): Vault {
  if (!vault) {
    if (existsSync(file)) {
      try {
        vault = JSON.parse(protect(readFileSync(file, "utf8"), false));
      } catch {
        throw Error("Kontoablage nicht lesbar");
      }
    } else save({ host: "urn:uuid:" + randomUUID(), accounts: [] });
  }
  return vault!;
}
function selected() {
  const v = profiles();
  return v.accounts.find((a) => a.client === v.active);
}
function allowed(g?: Grant) {
  return (
    !!g?.access &&
    g.scopes.includes(plan) &&
    g.scopes.includes("resource.invoke")
  );
}
function grant(t: any, previous?: Grant): Grant {
  if (
    !t.access_token ||
    !(t.expires_in > 0) ||
    t.token_type?.toLowerCase() !== "bearer"
  )
    throw Error("Ungültige OAuth-Antwort");
  return {
    access: t.access_token,
    refresh: t.refresh_token || previous?.refresh || "",
    expires: Date.now() + 1000 * t.expires_in,
    scopes:
      typeof t.scope === "string"
        ? t.scope.split(/\s+/)
        : previous?.scopes || [],
  };
}
async function request(url: string, opts: RequestInit = {}) {
  const r = await fetch(url, {
    signal: AbortSignal.timeout(20000),
    ...opts,
    redirect: "error",
  });
  if (!r.ok) {
    const body = await r.json().catch(() => ({}));
    const code =
      typeof body?.error === "string" ? body.error : body?.error?.code;
    const safe = (s: unknown) =>
      typeof s === "string" && /^[a-zA-Z0-9._-]{1,120}$/.test(s) ? s : "";
    const hint =
      (
        {
          401: "Anmeldung prüfen",
          403: "Berechtigung fehlt",
          429: "Nutzungslimit erreicht",
          503: "Dienst nicht verfügbar",
        } as Record<number, string>
      )[r.status] || "Anfrage abgelehnt";
    throw Object.assign(
      Error(
        [
          "OpenAI",
          r.status,
          hint,
          safe(code),
          safe(body?.error?.param),
          safe(r.headers.get("x-request-id")),
        ]
          .filter(Boolean)
          .join(" "),
      ),
      { status: r.status, code: safe(code) },
    );
  }
  return r;
}
async function discovery() {
  const d = await (
    await request(issuer + "/.well-known/openid-configuration")
  ).json();
  if (d.issuer !== issuer) throw Error("Unbekannter Aussteller");
  return d;
}
function endpoint(url: string) {
  if (new URL(url).origin !== issuer) throw Error("Ungültiger OIDC-Endpunkt");
  return url;
}
async function exchange(fields: Record<string, string>) {
  return (
    await request(issuer + "/api/accounts/oauth/token", {
      method: "POST",
      body: new URLSearchParams({ ...fields, resource }),
    })
  ).json();
}
export async function identity(jwt: string, client: string, nonce: string) {
  const parts = jwt.split(".");
  const decode = (s: string) =>
    JSON.parse(Buffer.from(s, "base64url").toString());
  const header = decode(parts[0]);
  if (parts.length !== 3 || header.alg !== "RS256" || !header.kid)
    throw Error("ID-Token ungültig");
  const { keys } = await (
    await request(endpoint((await discovery()).jwks_uri))
  ).json();
  const key = keys.find(
    (k: any) =>
      k.kid === header.kid &&
      k.kty === "RSA" &&
      (!k.use || k.use === "sig") &&
      (!k.alg || k.alg === "RS256"),
  );
  if (
    !key ||
    !verify(
      "RSA-SHA256",
      Buffer.from(parts[0] + "." + parts[1]),
      createPublicKey({ key, format: "jwk" }),
      Buffer.from(parts[2], "base64url"),
    )
  )
    throw Error("Signatur ungültig");
  const id = decode(parts[1]),
    now = Date.now() / 1000;
  const audience = Array.isArray(id.aud) ? id.aud : [id.aud];
  if (
    id.iss !== issuer ||
    !audience.includes(client) ||
    ((id.azp !== undefined || audience.length > 1) && id.azp !== client) ||
    typeof id.exp !== "number" ||
    id.exp <= now ||
    id.nbf > now ||
    id.nonce !== nonce ||
    typeof id.sub !== "string" ||
    !id.sub
  )
    throw Error("Identität ungültig");
  return id;
}
let cancelLogin: (() => void) | undefined;
let session = new AbortController();
let refreshing: Promise<void> | undefined;
async function login(label?: string) {
  if (signingOut) throw Error("Abmeldung läuft");
  cancelLogin?.();
  const v = profiles();
  const old =
    label === "new"
      ? undefined
      : label
        ? v.accounts.find((a) => a.label === label)
        : selected();
  if (label && label !== "new" && !old) throw Error("Unbekanntes Konto");
  const state = random(),
    nonce = random(),
    verifier = random();
  let busy = false,
    cancelled = false;
  const server = createServer(async (req, res) => {
    res.setHeader("Content-Type", "text/plain; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Referrer-Policy", "no-referrer");
    const cb = URL.parse(req.url || "/", redirect_uri);
    if (!cb) {
      res.writeHead(400).end();
      return;
    }
    const q = cb.searchParams;
    if (
      req.method !== "GET" ||
      req.headers.host !== new URL(redirect_uri).host ||
      cb.pathname !== "/auth/callback" ||
      busy ||
      q.get("state") !== state ||
      q.getAll("state").length !== 1
    ) {
      res.writeHead(400).end("Ungültige Rückgabe");
      return;
    }
    busy = true;
    try {
      const client = q.get("client_id") ?? old?.client,
        code = q.get("code");
      if (
        q.has("error") ||
        !code ||
        !client ||
        client === initial ||
        q.getAll("code").length !== 1 ||
        q.getAll("client_id").length > 1 ||
        (old
          ? client !== old.client
          : v.accounts.some((a) => a.client === client))
      )
        throw Error();
      const t = await exchange({
        grant_type: "authorization_code",
        code,
        code_verifier: verifier,
        redirect_uri,
        client_id: client,
      });
      const id = await identity(t.id_token, client, nonce);
      await refreshing;
      if (cancelled || (old && id.sub !== old.sub)) throw Error();
      const account = {
        client,
        sub: id.sub,
        label: old?.label || "Konto " + (v.accounts.length + 1),
        grant: grant(t),
      };
      save({
        ...v,
        active: client,
        accounts: [...v.accounts.filter((a) => a !== old), account],
      });
      session.abort();
      session = new AbortController();
      res.end(
        (allowed(account.grant)
          ? "ChatGPT-Plan verbunden."
          : "Angemeldet, Planfreigabe fehlt.") +
          " Zurück zu NEXUS wechseln und Status aktualisieren.",
      );
    } catch {
      res
        .writeHead(400)
        .end(
          "Anmeldung abgelehnt oder Prüfung fehlgeschlagen. Bitte in NEXUS erneut anmelden.",
        );
    } finally {
      stop();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  const address = server.address();
  if (!address || typeof address === "string")
    throw Error("Callback nicht verfügbar");
  const redirect_uri = "http://127.0.0.1:" + address.port + "/auth/callback";
  function stop() {
    cancelled = true;
    clearTimeout(timer);
    server.close();
    if (cancelLogin === stop) cancelLogin = undefined;
  }
  const timer = setTimeout(stop, 300000);
  cancelLogin = stop;
  const query = new URLSearchParams({
    response_type: "code",
    client_id: old?.client || initial,
    redirect_uri,
    scope,
    resource,
    state,
    nonce,
    ext_agent_host_id: v.host,
    code_challenge_method: "S256",
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
  });
  if (!old) query.set("agent_name_hint", agentName);
  else if (old.grant && !allowed(old.grant)) query.set("prompt", "consent");
  return { url: issuer + "/api/accounts/authorize?" + query };
}
async function renew(a: Account, g: Grant) {
  if (!g.refresh) throw Error("Bitte neu anmelden");
  try {
    const t = await exchange({
      grant_type: "refresh_token",
      client_id: a.client,
      refresh_token: g.refresh,
    });
    a.grant = grant(t, g);
    save(profiles());
  } catch (e: any) {
    if (
      [
        "invalid_grant",
        "invalid_refresh_token",
        "token_expired",
        "refresh_token_expired",
        "refresh_token_invalidated",
        "refresh_token_reused",
      ].includes(e.code)
    ) {
      delete a.grant;
      save(profiles());
    }
    throw e;
  }
}
let signingOut = false;
export async function accessToken(): Promise<string> {
  const a = selected();
  if (signingOut || !a?.grant || !allowed(a.grant))
    throw Error("ChatGPT-Planfreigabe fehlt");
  if (a.grant.expires < Date.now() + 60000) {
    refreshing ??= renew(a, a.grant).finally(() => {
      refreshing = undefined;
    });
    await refreshing;
  }
  if (signingOut || a !== selected() || !allowed(a.grant))
    throw Error("Kontoverbindung prüfen");
  return a.grant.access;
}
export { accessToken as planToken };
async function logout() {
  if (signingOut) throw Error("Abmeldung läuft");
  signingOut = true;
  cancelLogin?.();
  session.abort();
  try {
    await refreshing?.catch(() => {});
    const a = selected();
    if (!a?.grant) return { detail: "Lokal abgemeldet" };
    let revoked = false;
    try {
      if (a.grant.refresh) {
        const body = new URLSearchParams({
          token: a.grant.refresh,
          token_type_hint: "refresh_token",
          client_id: a.client,
        });
        for (let attempt = 0; attempt < 2; attempt++) {
          try {
            revoked =
              (
                await request(
                  endpoint((await discovery()).revocation_endpoint),
                  { method: "POST", body },
                )
              ).status === 200;
            break;
          } catch (e: any) {
            if (e.status < 500 || attempt === 1) break;
            await new Promise((resolve) => setTimeout(resolve, 750));
          }
        }
      }
    } catch {
      /* Clear credentials even when offline. */
    }
    delete a.grant;
    save(profiles());
    return {
      detail: revoked
        ? "Abgemeldet"
        : "Lokal abgemeldet. Widerruf in ChatGPT-Einstellungen prüfen.",
    };
  } finally {
    session = new AbortController();
    signingOut = false;
  }
}
export async function consume(r: Response, delta: (s: string) => void) {
  if (!r.body) throw Error("Kein Antwortstrom");
  const reader = r.body.pipeThrough(new TextDecoderStream()).getReader();
  let pending = "",
    text = "";
  try {
    while (true) {
      const part = await reader.read();
      pending += part.value ?? "";
      const blocks = pending.split(/\r?\n\r?\n/);
      pending = part.done ? "" : blocks.pop()!;
      for (const block of blocks) {
        const body = block
          .split(/\r?\n/)
          .filter((l) => l.startsWith("data:"))
          .map((l) => l.slice(5).trimStart())
          .join("\n");
        if (!body || body === "[DONE]") continue;
        let e;
        try {
          e = JSON.parse(body);
        } catch {
          throw Error("Ungültiges Streaming-Ereignis");
        }
        if (
          (e.type === "response.output_text.delta" ||
            e.type === "response.refusal.delta") &&
          typeof e.delta === "string"
        ) {
          text += e.delta;
          delta(e.delta);
        }
        if (
          e.type === "response.completed" &&
          e.response?.status === "completed" &&
          text.trim()
        ) {
          const u = e.response.usage;
          return {
            text,
            usage: u
              ? {
                  input_tokens: u.input_tokens,
                  output_tokens: u.output_tokens,
                  total_tokens: u.total_tokens,
                }
              : undefined,
          };
        }
        if (
          ["response.failed", "response.incomplete", "error"].includes(e.type)
        ) {
          const code = e.response?.error?.code || e.code;
          if (code === "subscription_sharing_usage_limit_exceeded")
            throw Object.assign(Error("429 Nutzungslimit erreicht"), {
              status: 429,
            });
          throw Error("OpenAI-Antwort fehlgeschlagen oder unvollständig");
        }
      }
      if (part.done) break;
    }
    throw Error("Antwort ohne vollständigen Abschluss");
  } finally {
    await reader.cancel().catch(() => {});
  }
}
export async function gpt(
  action: string,
  p: any,
  delta: (s: string) => void,
  signal: AbortSignal,
): Promise<any> {
  if (action === "status") {
    const a = selected(),
      connected = allowed(a?.grant);
    return {
      account: a?.label,
      accounts: profiles().accounts.map((a) => a.label),
      signedIn: !!a?.grant,
      connected,
      detail: connected
        ? a!.label + " · Plan freigegeben"
        : a?.grant
          ? "Angemeldet · Planfreigabe fehlt"
          : "ChatGPT nicht verbunden",
    };
  }
  if (action === "login") return login(p?.account);
  if (action === "logout") return logout();
  if (!["models", "run"].includes(action)) throw Error("Aktion unbekannt");
  const abort = AbortSignal.any([signal, session.signal]);
  const headers = { Authorization: "Bearer " + (await accessToken()) };
  const catalog = await (
    await request(resource + "/models", {
      headers,
      signal: AbortSignal.any([abort, AbortSignal.timeout(20000)]),
    })
  ).json();
  const models = catalog.models
    .filter((m: any) => m.visibility === "list" && typeof m.slug === "string")
    .map((m: any) => ({
      id: m.slug,
      name: m.display_name || m.slug,
      efforts: (m.supported_reasoning_levels ?? [])
        .map((l: any) => l.effort)
        .filter((v: any) => typeof v === "string"),
    }));
  if (action === "models") return models;
  const model =
    p.model && p.model !== "auto"
      ? models.find((m: any) => m.id === p.model)
      : models[0];
  if (!model) throw Error("Modell nicht im Kontokatalog");
  const effort = p.effort === "auto" ? undefined : p.effort;
  if (effort && !model.efforts.includes(effort))
    throw Error("Reasoning-Stufe nicht im Kontokatalog");
  const input = p.messages.map(
    ({ role, content }: { role: string; content: string }) => {
      if (
        !["system", "developer", "user", "assistant"].includes(role) ||
        typeof content !== "string"
      )
        throw Error("Ungültige Nachricht");
      return { role: role === "system" ? "developer" : role, content };
    },
  );
  const body = JSON.stringify({
    input,
    model: model.id,
    stream: true,
    store: false,
    reasoning: effort ? { effort } : undefined,
  });
  const response = await request(resource + "/responses", {
    method: "POST",
    headers: { ...headers, "Content-Type": "application/json" },
    body,
    signal: abort,
  });
  return { ...(await consume(response, delta)), model: model.id };
}
export function sessionSignal() {
  return session.signal;
}
