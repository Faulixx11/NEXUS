import { randomUUID } from "node:crypto";
import type { DatabaseSync } from "node:sqlite";

type Provider = "Wikipedia" | "Crossref";
type Hit = {
  evidence?: Evidence;
  evidenceError?: string;
  title: string;
  url: string;
  excerpt: string;
  attribution: string;
};
type Source = {
  provider: Provider;
  query: string;
  error?: string;
  hits: Hit[];
};
type Report = {
  deep?: boolean;
  id: string;
  created: number;
  questions: string[];
  sources: Source[];
};

function clean(value: unknown, max = 500) {
  if (typeof value !== "string") return "";
  const text = value
    .slice(0, 8000)
    .replace(/<[^>]*>/g, " ")
    .replaceAll("&amp;", "&")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&nbsp;", " ")
    .replace(/\s+/gu, " ")
    .trim();
  return text.length > max ? text.slice(0, max) + "…" : text;
}
function parse(provider: Provider, data: any): Hit[] {
  const wiki = provider === "Wikipedia";
  const rows = wiki ? data?.query?.search : data?.message?.items;
  if (!Array.isArray(rows)) throw Error("Antwortformat ungültig");
  const results = new Map<string, Hit>();
  for (const item of rows.slice(0, 3)) {
    const title = clean(wiki ? item?.title : item?.title?.[0], 250);
    if (!title) continue;
    if (wiki) {
      if (!Number.isSafeInteger(item.pageid) || item.pageid < 1) continue;
      const url = "https://de.wikipedia.org/?curid=" + item.pageid;
      results.set(url, {
        title,
        url,
        excerpt: clean(item.snippet),
        attribution: "Wikipedia-Mitwirkende · CC BY-SA 4.0 · Suchauszug",
      });
    } else {
      const doi = item.DOI;
      if (
        typeof doi !== "string" ||
        doi.length > 250 ||
        !/^10\.\d{4,9}\/\S+$/.test(doi)
      )
        continue;
      const url =
        "https://doi.org/" + doi.split("/").map(encodeURIComponent).join("/");
      const year = item.published?.["date-parts"]?.[0]?.[0];
      const author = clean(item.author?.[0]?.family || item.publisher, 100);
      const excerpt = clean(item.abstract);
      results.set(url.toLowerCase(), {
        title,
        url,
        excerpt,
        attribution: [
          author,
          Number.isInteger(year) ? year : "o. D.",
          excerpt ? "Abstract-Auszug" : "Nur Metadaten",
        ]
          .filter(Boolean)
          .join(" · "),
      });
    }
  }
  if (rows.length && !results.size)
    throw Error("Keine zitierfähigen Datensätze");
  return [...results.values()];
}

async function lookup(provider: Provider, query: string) {
  const wiki = provider === "Wikipedia";
  const url = new URL(
    wiki
      ? "https://de.wikipedia.org/w/api.php"
      : "https://api.crossref.org/works",
  );
  url.search = new URLSearchParams(
    wiki
      ? {
          action: "query",
          format: "json",
          list: "search",
          srsearch: query,
          srlimit: "3",
          srprop: "snippet",
          srnamespace: "0",
        }
      : { "query.bibliographic": query, rows: "3" },
  ).toString();
  return parse(provider, await fetchJSON(url));
}
async function fetchJSON(url: URL) {
  const res = await fetch(url, {
    headers: {
      Accept: "application/json",
      "User-Agent": "NEXUS-Research/0.1 (local personal research; Node.js)",
    },
    signal: AbortSignal.timeout(9000),
    redirect: "error",
    credentials: "omit",
  });
  if (!res.ok || !res.body) {
    await res.body?.cancel();
    throw Error("HTTP " + res.status);
  }
  const reader = res.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 1500000) {
      await reader.cancel();
      throw Error("Antwort zu groß");
    }
    chunks.push(value);
  }
  return JSON.parse(Buffer.concat(chunks).toString("utf8"));
}
type Evidence = {
  revision: string;
  license: string;
  characters: number;
  passages: string[];
  overlappingTerms: string[];
  matchingDOIs: string[];
  limitations: string;
};
function terms(text: string) {
  const omit = new Set([
    "oder",
    "unter",
    "durch",
    "eine",
    "einer",
    "einen",
    "werden",
    "wird",
    "diese",
    "dieser",
    "sich",
    "auch",
    "nach",
    "über",
    "welche",
    "welcher",
    "dass",
    "sind",
    "the",
    "with",
    "that",
    "from",
    "this",
  ]);
  return new Set(
    (text.toLowerCase().match(/[\p{L}\p{N}]{4,}/gu) ?? []).filter(
      (w) => !omit.has(w),
    ),
  );
}
function citation(raw: unknown) {
  if (typeof raw !== "string") return "";
  try {
    const url = new URL(raw);
    if (
      /^(?:https?:)$/.test(url.protocol) &&
      /^(dx\.)?doi\.org$/.test(url.hostname)
    )
      return decodeURIComponent(url.pathname.slice(1)).toLowerCase();
  } catch {}
  return "";
}
// Only use numeric page IDs from the search. Never request a URL from article content.
async function enrich(report: Report) {
  const pages = new Map<string, any>();
  let stopped = report.sources.some(
    (s) => s.provider === "Wikipedia" && s.error,
  );
  for (const source of report.sources) {
    if (source.provider !== "Wikipedia" || !source.hits[0]) continue;
    const hit = source.hits[0];
    const pageid = new URL(hit.url).searchParams.get("curid")!;
    if (!pages.has(pageid)) {
      if (stopped) {
        hit.evidenceError = "Nach Abruffehler ausgelassen";
        continue;
      }
      const url = new URL("https://de.wikipedia.org/w/api.php");
      url.search = new URLSearchParams({
        action: "query",
        format: "json",
        formatversion: "2",
        pageids: pageid,
        prop: "extracts|info|extlinks",
        explaintext: "1",
        ellimit: "200",
      }).toString();
      try {
        pages.set(pageid, await fetchJSON(url));
      } catch (e) {
        stopped = true;
        hit.evidenceError =
          "Artikelabruf fehlgeschlagen" +
          (e instanceof Error && /^HTTP \d{3}$/.test(e.message)
            ? " · " + e.message
            : "");
        continue;
      }
    }
    const response = pages.get(pageid);
    const page = response?.query?.pages?.[0];
    if (
      page?.pageid !== Number(pageid) ||
      !Number.isSafeInteger(page.lastrevid) ||
      page.lastrevid <= 0 ||
      typeof page.extract !== "string" ||
      !page.extract.trim()
    ) {
      hit.evidenceError = "Artikeltext oder Version fehlt";
      continue;
    }
    const body = page.extract.slice(0, 120000);
    const keys = terms(source.query);
    const clauses = body
      .split(/(?<=[.!?])\s+|\n+/gu)
      .map((text: string) => text.trim())
      .filter((text: string) => text.length > 35) as string[];
    const ranked = clauses
      .map((text) => {
        const excerpt = text.length > 550 ? text.slice(0, 550) + "…" : text;
        const words = terms(excerpt);
        return { excerpt, score: [...keys].filter((w) => words.has(w)).length };
      })
      .filter((c) => c.score)
      .sort((a, b) => b.score - a.score);
    const passages = [...new Set(ranked.map((c) => c.excerpt))].slice(0, 2);
    const literature =
      report.sources.find(
        (s) => s.query === source.query && s.provider === "Crossref",
      )?.hits ?? [];
    const termsInLiterature = terms(
      literature.map((h) => h.title + " " + h.excerpt).join(" "),
    );
    const overlappingTerms = [...terms(passages.join(" "))]
      .filter((w) => termsInLiterature.has(w))
      .slice(0, 10);
    const links = new Set(
      (Array.isArray(page.extlinks) ? page.extlinks : [])
        .slice(0, 200)
        .map((entry: any) => citation(entry?.url)),
    );
    const matchingDOIs = literature
      .filter((h) => links.has(citation(h.url)))
      .map((h) => h.url);
    hit.evidence = {
      revision: "https://de.wikipedia.org/w/index.php?oldid=" + page.lastrevid,
      license: "https://creativecommons.org/licenses/by-sa/4.0/",
      characters: body.length,
      passages,
      overlappingTerms,
      matchingDOIs,
      limitations:
        "Wikipedia-Klartext" +
        (body.length < page.extract.length
          ? " auf 120.000 Zeichen gekürzt"
          : "") +
        ". Bis zu zwei Sätze nach Suchworttreffern, je höchstens 550 Zeichen. DOI-Vergleich mit den ersten 200 externen Links. Gemeinsame Begriffe in Passagen und Crossref-Titeln oder Abstract-Auszügen und identische DOI belegen keine inhaltliche Übereinstimmung. Keine Prüfung der Studienvolltexte.",
    };
  }
}

export function atlas(db: DatabaseSync) {
  db.exec(
    "CREATE TABLE IF NOT EXISTS research_reports(id TEXT PRIMARY KEY,data TEXT NOT NULL)",
  );
  let running = false;
  const list = () =>
    db
      .prepare("SELECT data FROM research_reports ORDER BY rowid DESC")
      .all()
      .map((row) => JSON.parse(String(row.data)) as Report);
  async function run(p: { text?: string; remove?: string; deep?: boolean }) {
    if (p.remove) {
      db.prepare("DELETE FROM research_reports WHERE id=?").run(p.remove);
      return;
    }
    if (running) throw Error("Recherche läuft bereits");
    if (
      typeof p.text !== "string" ||
      p.text.length > 700 ||
      /-----BEGIN .*PRIVATE KEY-----|\b(?:sk-|ghp_|github_pat_)[a-zA-Z0-9_-]{18,}|Bearer\s+\S{12,}/i.test(
        p.text,
      )
    )
      throw Error("Suchtext prüfen");
    const questions = [
      ...new Set(
        p.text
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    ];
    if (
      !questions.length ||
      questions.length > 3 ||
      questions.some((q) => q.length < 3 || q.length > 220)
    )
      throw Error("Eine bis drei Zeilen mit jeweils 3–220 Zeichen eingeben");
    running = true;
    try {
      const report: Report = {
        id: randomUUID(),
        created: Date.now(),
        questions,
        sources: [],
      };
      // One sequential stream per host. Do not retry failed endpoints in this run.
      const groups = await Promise.all(
        (["Wikipedia", "Crossref"] as const).map(async (provider) => {
          const sources: Source[] = [];
          let failed = false;
          for (const query of questions) {
            const entry: Source = { provider, query, hits: [] };
            if (failed)
              entry.error = "Nach Fehler bei diesem Anbieter ausgelassen";
            else
              try {
                entry.hits = await lookup(provider, query);
              } catch (e) {
                failed = true;
                const detail = e instanceof Error ? e.message : "";
                entry.error =
                  /^(HTTP \d{3}|Antwort zu groß|Antwortformat ungültig|Keine zitierfähigen Datensätze)$/.test(
                    detail,
                  )
                    ? detail
                    : "Abruf oder Verarbeitung fehlgeschlagen";
              }
            sources.push(entry);
          }
          return sources;
        }),
      );
      report.sources = groups.flat();
      if (p.deep === true) {
        report.deep = true;
        await enrich(report);
      }
      db.prepare("INSERT INTO research_reports VALUES(?,?)").run(
        report.id,
        JSON.stringify(report),
      );
      return report.id;
    } finally {
      running = false;
    }
  }
  return { list, run };
}
