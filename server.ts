import { localImage } from "./localImage.ts";
import { trials } from "./trials.ts";
import { flow } from "./flow.ts";
import { atlas } from "./atlas.ts";
import { cabinet } from "./cabinet.ts";
import { handoffs } from "./handoff.ts";
import { policies } from "./policies.ts";
import { calculate } from "./efficiency.ts";
import { journal } from "./journal.ts";
import { follow } from "./follow.ts";
import { observations } from "./intelligence.ts";
import { research } from "./sources.ts";
import { inspect } from "./github.ts";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { DatabaseSync, backup } from "node:sqlite";
import { mkdirSync, readFileSync } from "node:fs";
import { randomUUID } from "node:crypto";
import { engine } from "./runs.ts";
import { openStorage } from "./storage.ts";
import { workspace } from "./workspace.ts";
import { fileURLToPath } from "node:url";
import { archive, route } from "./core.ts";
import { company } from "./company.ts";
import { scheduler } from "./missions.ts";
import { gpt } from "./gpt.ts";
import { clearCodexThread, codex } from "./codex.ts";
const demo = process.argv.includes("--demo"),
  port = demo ? 4318 : 4317;
const host = "127.0.0.1:" + port,
  session = randomUUID();
const { db, backupDir } = await openStorage(demo);
const store = archive(db),
  org = company(db),
  jobs = scheduler(db);
const policiesStore = policies(db, store);
const researchDesk = atlas(db),
  filing = cabinet(db);
const trial = trials(db);
const tasks = follow(db);
const schedules = flow(db);
setInterval(() => {
  try {
    schedules.tick(Date.now());
  } catch {
    console.error("Zeitplan konnte nicht verarbeitet werden");
  }
}, 10000).unref();
const transfers = handoffs(db, store, org);
journal(db, "", "");
if (demo)
  jobs.create(
    "Beispiel: Prüfe die Dokumentation.\n- [ ] Quellen ergänzen\nWelche Tests fehlen?",
    "",
  );
const runs = engine(db, store, org, gpt, codex);
createServer(async (req, res) => {
  res.setHeader(
    "Content-Security-Policy",
    "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'",
  );
  res.setHeader("Cache-Control", "no-store");
  res.setHeader("X-Content-Type-Options", "nosniff");
  const reply = (value: any) => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify(value ?? {}));
  };
  try {
    if (
      req.headers.host !== host ||
      req.headers["sec-fetch-site"] === "cross-site"
    )
      throw Error("Host abgelehnt");
    if (req.method === "GET") {
      if (req.url === "/events") {
        if (
          !req.headers.cookie
            ?.split("; ")
            .includes("nexus" + port + "=" + session)
        )
          throw Error("Sitzung fehlt");
        res.writeHead(200, {
          "Content-Type": "text/event-stream",
          "Cache-Control": "no-store",
        });
        const revision = db.prepare("SELECT total_changes() AS revision");
        let previous = -1,
          ticks = 0;
        const push = () => {
          const next = Number(revision.get()?.revision);
          if (next !== previous) {
            res.write("id: " + next + "\ndata: " + next + "\n\n");
            previous = next;
          } else if (++ticks % 40 === 0) res.write(": heartbeat\n\n");
        };
        push();
        const timer = setInterval(push, 350);
        res.on("close", () => clearInterval(timer));
        return;
      }
      if (req.url === "/favicon.ico") return res.writeHead(204).end();
      if (req.url === "/health") return reply({ service: "NEXUS" });
      const path = req.url === "/" ? "/index.html" : req.url!;
      if (
        !/^\/(index\.html|assets\/[\w.-]+\.(css|js|mjs|traineddata\.gz))$/.test(
          path,
        )
      )
        throw Error("Pfad abgelehnt");
      res.setHeader(
        "Content-Type",
        path.endsWith(".html")
          ? "text/html"
          : path.endsWith(".css")
            ? "text/css"
            : path.endsWith(".gz")
              ? "application/octet-stream"
              : "text/javascript",
      );
      if (path === "/index.html")
        res.setHeader(
          "Set-Cookie",
          "nexus" +
            port +
            "=" +
            session +
            "; HttpOnly; SameSite=Strict; Path=/",
        );
      return res.end(
        readFileSync(fileURLToPath(new URL("./dist" + path, import.meta.url))),
      );
    }
    if (
      req.method !== "POST" ||
      req.url != "/api" ||
      req.headers.origin !== "http://" + host ||
      req.headers["content-type"] !== "application/json" ||
      !req.headers.cookie?.split("; ").includes("nexus" + port + "=" + session)
    )
      throw Error("Sitzung ungültig. Seite neu laden.");
    const parts = [];
    let size = 0;
    for await (const b of req) {
      if ((size += b.length) > 250000) throw Error("Eingabe zu lang");
      parts.push(b);
    }
    const { a, p = {} } = JSON.parse(Buffer.concat(parts).toString());
    if (
      p.text &&
      (typeof p.text !== "string" ||
        /-----BEGIN .*PRIVATE KEY-----|\b(?:sk-|ghp_|github_pat_)[a-zA-Z0-9_-]{18,}|Bearer\s+\S{12,}/i.test(
          p.text,
        ))
    )
      throw Error("Eingabe prüfen. Keine Zugangsdaten einfügen.");
    if (a === "localImage" && !demo) return reply(await localImage(p));
    if (a === "journal") return reply(journal(db, p.query, p.project));
    if (a === "follow") {
      tasks.change(p);
      store.log("Aufgabenstatus", p.status);
      return reply({});
    }
    if (a === "flow") {
      schedules.act(p);
      store.log("Zeitplan", p.action);
      return reply({});
    }
    if (a === "cabinet") {
      filing.act(p);
      store.log("Ordner aktualisiert");
      return reply({});
    }
    if (a === "atlas") {
      if (demo && !p.remove) throw Error("Demo ohne Netz");
      const report = await researchDesk.run(p);
      store.log(
        "ATLAS",
        p.remove ? "Bericht entfernt" : "Quellensuche beendet",
      );
      return reply(report ?? {});
    }
    if (a === "research" && !demo) return reply(await research(p.query));
    if (a === "policy") {
      if (runs.active.size) throw Error("Erst laufende Aufträge abschließen");
      if (p.key === "restore") {
        policiesStore.restore(p.version);
        return reply({});
      }
      policiesStore.update(
        p.key === "adaptive"
          ? "Feedback-Routing"
          : p.key === "auditTeam"
            ? "Textprüfung"
            : "Profil · " + p.agent,
        () => {
          if (["adaptive", "auditTeam"].includes(p.key))
            store.set(p.key, p.value === true ? "yes" : "no");
          else {
            if (
              !org.state().agents.some((agent) => agent.name === p.agent) ||
              !["", "GPT", "Codex"].includes(p.runtime) ||
              typeof p.model !== "string" ||
              typeof p.effort !== "string"
            )
              throw Error("Ungültiges Profil");
            const rules = JSON.parse(String(store.get("rules") || "{}"));
            store.set(
              "rules",
              JSON.stringify({
                ...rules,
                [p.agent]: {
                  runtime: p.runtime,
                  model: p.model,
                  effort: p.effort,
                },
              }),
            );
          }
        },
      );
      return reply({});
    }
    if (a === "state")
      return reply({
        ...store.state(),
        trials: trial.list(),
        atlas: researchDesk.list(),
        flows: schedules.list(),
        inbox: schedules.inbox(),
        cabinet: filing.state(),
        followups: tasks.list(),
        handoffs: transfers.list(),
        versions: policiesStore.list(),
        ...org.state(),
        missions: jobs.list(),
        demo,
        busy: runs.active.size > 0,
        runs: runs.list(),
        observations: observations(db),
        rules: JSON.parse(String(store.get("rules") || "{}")),
        adaptive: store.get("adaptive") === "yes",
        auditTeam: store.get("auditTeam") === "yes",
        budget: {
          calls: Number(store.get("calls") || 6),
          parallel: Number(store.get("parallel") || 2),
          minutes: Number(store.get("minutes") || 10),
        },
      });
    if (a === "budget") {
      if (runs.active.size)
        throw Error("Budget nach laufenden Aufträgen ändern");
      const bounds = { calls: 20, parallel: 2, minutes: 60 };
      for (const [key, max] of Object.entries(bounds))
        if (!Number.isInteger(p[key]) || p[key] < 1 || p[key] > max)
          throw Error("Ungültige Grenze");
      for (const key of Object.keys(bounds)) store.set(key, String(p[key]));
      store.log("Auftragsgrenzen aktualisiert");
      return reply({});
    }
    if (a === "stop") {
      runs.stop(p.id);
      return reply({});
    }
    if (a === "create") {
      jobs.create(p.text, p.project || "");
      store.log("Textprüfung begonnen");
      return reply({});
    }
    if (a === "task") {
      jobs.act(p.id, p.action);
      store.log("Mission", p.action);
      return reply({});
    }
    if (a === "company" && p.action === "github") {
      if (demo) throw Error("Demo ohne GitHub");
      const repo = org
        .state()
        .projects.find((x) => x.name === p.data.name)?.repo;
      if (typeof repo !== "string") throw Error("Projekt zuerst speichern");
      const results = await inspect(repo, p.data.section);
      store.log("Öffentliches GitHub-Projekt gelesen", p.data.section);
      return reply(results);
    }
    if (a === "company") {
      if (runs.active.size) throw Error("Laufende Anfrage zuerst stoppen");
      try {
        const result = org.act(p.action, p.data);
        store.log("Organisation", p.action);
        return reply(result);
      } catch (e) {
        store.log("Aktion abgelehnt");
        throw e;
      }
    }
    if (a === "backup" && !demo) {
      await backup(db, backupDir + "/backup-" + Date.now() + ".sqlite");
      return reply({});
    }
    if (a !== "new" && runs.locked(p.id)) throw Error("Anfrage läuft");
    if (a === "createHandoff" || a === "acceptHandoff") {
      if (typeof p.text !== "string" || !p.text.trim())
        throw Error("Text fehlt");
      if (a === "createHandoff") transfers.create(p.id, p.text);
      else transfers.accept(p.id, p.text);
      return reply({});
    }
    if (a === "math") {
      const answer = calculate(p.text);
      if (!answer || !store.chat(p.id)) throw Error("Ungültige Rechnung");
      db.exec("SAVEPOINT arithmetic");
      try {
        store.add(p.id, "user", p.text, "Owner");
        store.add(p.id, "assistant", answer, "Lokal · Rechner (15 Stellen)");
        store.log("Rechner", "Lokal ohne Modell");
        db.exec("RELEASE arithmetic");
      } catch (e) {
        db.exec("ROLLBACK TO arithmetic; RELEASE arithmetic");
        throw e;
      }
      return reply({});
    }
    if (a === "delete" && !demo && store.chat(p.id)) clearCodexThread(p.id);
    if (runs.active.size && ["logout", "login", "reset"].includes(a))
      throw Error("Anfrage läuft");
    if (
      ["rate", "new", "branch", "edit", "archive", "delete", "import"].includes(
        a,
      )
    )
      return reply(store.change(a, p));
    if (
      a === "mode" &&
      ["Eco", "Balanced", "Performance", "Maximum", "Manual"].includes(p.mode)
    ) {
      store.set("mode", p.mode);
      return reply({});
    }
    if (
      a === "observation" &&
      Number.isFinite(p.value) &&
      p.value >= 0 &&
      p.value <= 100
    ) {
      store.log("Manueller Messpunkt", p.value + " % verbleibend laut Owner");
      return reply({});
    }
    if (a === "reset") {
      store.set("limit", "");
      store.log("Limit manuell freigegeben");
      return reply({});
    }
    if (demo) throw Error("Demo ohne Kontozugriff");
    const signal = AbortSignal.timeout(30000);
    if (["login", "status", "logout", "models", "probe"].includes(a)) {
      return reply(
        await (a === "probe" ? codex : gpt)(
          a === "probe" ? "status" : a,
          p,
          () => {},
          signal,
        ),
      );
    }
    if (a.startsWith("ws.")) {
      try {
        const data = await workspace(a, p);
        store.log("Workspace", a);
        return reply(data);
      } catch (e) {
        store.log("Workspace abgelehnt", a);
        throw e;
      }
    }
    if (a === "experiment") {
      if (
        !p.text?.trim() ||
        p.first === p.second ||
        store.get("limit") ||
        runs.active.size ||
        Number(store.get("calls") || 6) < 2
      )
        throw Error(
          "Zwei verschiedene Modelle, freie Plätze und Budget für zwei Aufrufe erforderlich",
        );
      const catalog = await gpt("models", {}, () => {}, signal);
      if (
        ![p.first, p.second].every((id) =>
          catalog.some((m: any) => m.id === id),
        )
      )
        throw Error("Modell fehlt");
      if (
        p.expected !== undefined &&
        (typeof p.expected !== "string" || p.expected.length > 500)
      )
        throw Error("Sollwert ungültig");
      const pair: string[] = [];
      const batch = randomUUID().slice(0, 8);
      for (const [index, model] of [p.first, p.second].entries()) {
        const id = store.change("new", {
          title: "Versuch " + batch + " · " + (index ? "B" : "A"),
          agent: "",
        });
        pair.push(id!);
        runs
          .start({ id, text: p.text, model, runtime: "GPT" }, () => {})
          .catch(() => store.log("Versuch unterbrochen", batch));
      }
      if (p.expected?.trim())
        trial.add(batch, pair[0], pair[1], p.expected.trim());
      return reply({ batch });
    }
    if (a === "propose") {
      if (store.get("limit")) throw Error("Nutzung pausiert");
      if (
        p.chatId &&
        (!p.persistent ||
          store.chat(p.chatId)?.title !== "Codex · Änderungsvorschlag" ||
          store.chat(p.chatId)?.agent)
      )
        throw Error("Ungültiger Vorschlagschat");
      const id =
        p.chatId ||
        store.change("new", {
          title: "Codex · Änderungsvorschlag",
          agent: "",
        });
      let text = "";
      await runs.start(
        {
          id,
          text: p.text,
          model: p.model,
          effort: p.effort,
          runtime: "Codex",
          persistent: p.persistent === true,
        },
        (part) => {
          text += part;
        },
      );
      return reply({ text, chatId: id });
    }
    if (a === "resume") {
      const work = runs.start({ resume: p.resume }, () => {});
      work.catch(() => {});
      await new Promise((resolve) => setImmediate(resolve));
      if (!runs.list().some((r) => r.id === p.resume && r.status === "running"))
        await work;
      return reply({});
    }
    if (a !== "send") throw Error("Aktion unbekannt");
    res.setHeader("Content-Type", "application/x-ndjson");
    const work = runs.start({ ...p, resume: undefined }, (s) => {
      if (!res.destroyed) res.write(JSON.stringify({ delta: s }) + "\n");
    });
    if (runs.locked(p.id)) res.flushHeaders();
    await work;
    if (
      store.get("auditTeam") === "yes" &&
      ["CEO-Team", "CEO Plus"].includes(p.runtime)
    ) {
      const report = store.history(p.id).at(-1)?.content;
      if (typeof report === "string")
        try {
          jobs.create(report.slice(0, 10000), store.chat(p.id).project);
          store.log("Automatische Textprüfung gestartet");
        } catch {
          store.log("Textprüfung fehlgeschlagen");
        }
    }
    if (!res.destroyed) res.end('{"done":true}\n');
  } catch (e: any) {
    const error = e.message || "Fehler";
    if (res.headersSent) res.end(JSON.stringify({ error }) + "\n");
    else {
      res.statusCode = 400;
      reply({ error });
    }
  }
})
  .listen(port, "127.0.0.1", () => {
    console.log("NEXUS http://" + host);
    if (process.platform === "win32" && process.argv.includes("--open")) {
      const browser = spawn("explorer.exe", ["http://" + host], {
        stdio: "ignore",
        windowsHide: true,
      });
      browser.on("error", () => console.log("Browser bitte manuell öffnen."));
      browser.unref();
    }
  })
  .on("error", () => {
    console.error("Lokaler Port nicht verfügbar: " + host);
    process.exitCode = 1;
  });
