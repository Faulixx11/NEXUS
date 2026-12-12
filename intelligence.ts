import type { DatabaseSync } from "node:sqlite";

// Only earlier roles can be dependencies, so a custom ordering cannot introduce a cycle.
export function graph(text: string, research = false) {
  const roles: string[][] = [];
  const add = (name: string, goal: string) => {
    if (!roles.some(([agent]) => agent === name)) roles.push([name, goal]);
  };
  for (const line of text.split(/\r?\n/)) {
    const match = /^@([^:]{1,90}):\s*(.+)$/u.exec(line.trim());
    if (
      match &&
      match[1].trim() &&
      match[2].trim() &&
      !["CEO", "Requirements Auditor"].includes(match[1].trim())
    )
      add(match[1].trim(), match[2].trim());
  }
  const automatic = !roles.length;
  if (
    research ||
    (automatic && /studie|forschung|quelle|wissenschaft|literatur/i.test(text))
  )
    add(
      "Scientific Analyst",
      "Ordne Aussagen der verfügbaren Evidenz zu. Gib Unsicherheit und konkrete Evidenzlücken an. Keine Quellen erfinden.",
    );
  if (automatic) {
    if (/lern|schule|unterricht|übung|curriculum/i.test(text))
      add(
        "Curriculum Designer",
        "Formuliere messbare Lernziele, eine gestufte Lernsequenz und eine passende Beispielübung mit Lösung.",
      );
    if (/design|layout|oberfläche|ux\b|barrierefrei/i.test(text))
      add(
        "UX Designer",
        "Entwirf den primären Nutzerweg samt Leer- und Fehlerzuständen, Tastaturbedienung und überprüfbaren Interaktionskriterien.",
      );
    if (
      /software|repo|code|programm|bug|datenbank|architektur|frontend|backend|schnittstelle|implementier/i.test(
        text,
      )
    )
      add(
        "Software Architect",
        /bug|fehler|debug/i.test(text)
          ? "Grenze Fehlerursachen ein. Beschreibe Reproduktion, kleinste Korrektur und Rückfallrisiken. Kennzeichne ungetestete Hypothesen."
          : "Definiere Komponenten, Datenfluss und Schnittstellen. Schlage eine minimale, rücknehmbare Änderung samt Risiken vor.",
      );
    if (/testplan|tests?\b|regression|qualitätsprüfung|abnahme/i.test(text))
      add(
        "Test Engineer",
        "Erstelle zum Entwurf konkrete Positiv-, Negativ- und Grenztests mit Eingabe und Sollwert. Trenne vorgeschlagene von ausgeführten Prüfungen.",
      );
    if (/datenschutz|sicherheit|security|berechtigung/i.test(text))
      add(
        "Security Reviewer",
        "Prüfe Datenflüsse und Berechtigungen. Ordne jedem Risiko eine Schutzmaßnahme und ein Abnahmekriterium zu.",
      );
    if (!roles.length)
      add(
        "Project Planner",
        "Zerlege das Ziel in priorisierte Schritte mit Voraussetzungen, prüfbaren Ergebnissen und offenen Entscheidungen.",
      );
  }
  add(
    "Requirements Auditor",
    "Prüfe die vorliegenden Entwürfe unabhängig am Auftrag. Benenne konkret unerfüllte Kriterien, Widersprüche und fehlende Belege.",
  );
  return roles.map(([agent, task], index) => {
    const earlier = roles.slice(0, index).map(([name]) => name);
    const deps =
      agent === "Requirements Auditor"
        ? earlier
        : [
              "Test Engineer",
              "Security Reviewer",
              "Code Reviewer",
              "Learning Evaluator",
            ].includes(agent)
          ? earlier.filter(
              (name) =>
                ![
                  "Test Engineer",
                  "Security Reviewer",
                  "Code Reviewer",
                  "Learning Evaluator",
                ].includes(name),
            )
          : earlier.filter((name) => name === "Scientific Analyst");
    return [agent, task, ...deps];
  });
}
export function observations(db: DatabaseSync) {
  return db
    .prepare(
      `SELECT json_extract(s.value,'$.agent') agent,json_extract(s.value,'$.model') model,json_extract(s.value,'$.runtime') runtime,json_extract(s.value,'$.effort') effort,count(*) n, count(m.rating) rated, sum(case when m.rating=1 then 1 else 0 end) positive,round(avg(json_extract(s.value,'$.ms'))) ms,sum(json_extract(s.value,'$.tokens')) tokens FROM executions e,json_each(e.data,'$.steps') s JOIN messages m ON m.n=json_extract(s.value,'$.answer') AND m.chat=json_extract(s.value,'$.chat') GROUP BY agent,model,runtime,effort ORDER BY rated DESC`,
    )
    .all();
}
export function recommendation(rows: any[], agent: string, runtime: string) {
  return rows
    .filter(
      (x) =>
        x.agent === agent &&
        x.runtime === runtime &&
        x.rated >= 3 &&
        x.positive / x.rated >= 0.75,
    )
    .sort(
      (a, b) =>
        (b.positive + 1) / (b.rated + 2) - (a.positive + 1) / (a.rated + 2) ||
        a.ms - b.ms,
    )[0];
}
export function automaticTeam(text: string) {
  if (!text.trim() || text.length > 12000) return false;
  return (
    /^@[^:\n]{1,90}:/m.test(text) ||
    (graph(text).length >= 3 &&
      /entwick|erstelle|überarbeite|verbesser|plane|baue|prüfe|implementier|analysier|entwirf|koordiniere|team/i.test(
        text,
      ))
  );
}
export function teamRuntime(agent: string, text: string, rule?: string) {
  if (rule) return rule;
  return /^(Software Architect|Frontend Developer|Backend Developer|Debugging Specialist|Code Reviewer|Test Engineer|Database Engineer)$/.test(
    agent,
  ) && /\b(codex|repo|repository|git|debug|refactor|quellcode)\b/i.test(text)
    ? "Codex"
    : "GPT";
}
export function folders(data: any) {
  const groups: Record<string, Set<string>> = {
    GPT: new Set(),
    Codex: new Set(),
    "ChatGPT · manuell": new Set(),
    Lokal: new Set(),
  };
  for (const r of data.runs)
    for (const step of r.steps) groups[step.runtime]?.add(step.chat);
  for (const h of data.handoffs)
    for (const s of h.steps) groups["ChatGPT · manuell"].add(s.id);
  for (const c of data.chats) {
    if (
      c.messages.some((m: any) =>
        /^(Manuell |Auftrag zur Übergabe)/.test(m.source),
      )
    )
      groups["ChatGPT · manuell"].add(c.id);
    if (!Object.values(groups).some((g) => g.has(c.id))) groups.Lokal.add(c.id);
  }
  return groups;
}
