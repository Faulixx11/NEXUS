const duties: Record<string, string> = {
  COO: "Plane Reihenfolge, Zuständigkeiten und Übergaben. Melde blockierende Abhängigkeiten.",
  CTO: "Entscheide über Architektur, Laufzeitumgebung und technische Risiken.",
  CFO: "Begrenze Aufrufe, nenne gemessene Nutzung getrennt von Schätzungen und vermeide Mehrkosten.",
  CQO: "Lege Abnahmekriterien fest und prüfe unabhängige Nachweise.",
  CKO: "Ordne Erkenntnisse nach Quelle, Aktualität und Verlässlichkeit.",
  CSO: "Vergleiche Handlungsoptionen anhand von Nutzen und Risiken.",
  CISO: "Prüfe Zugriffsgrenzen, Datenweitergabe und notwendige Freigaben.",
  Engineering:
    "Liefere betroffene Komponenten, minimale Änderungen, Tests und Rücknahmeweg.",
  "Research & Science":
    "Trenne Befunde, Quellen, Methoden und offene Hypothesen. Erfinde keine Belege.",
  "Creative & Design":
    "Beschreibe konkrete Gestaltung, Nutzerwege und barrierefreie Zustände.",
  Education:
    "Formuliere Lernziel, Übung mit Lösung und überprüfbares Erfolgskriterium.",
  "Strategy & Planning":
    "Priorisiere Alternativen und benenne Abhängigkeiten sowie Entscheidungsbedarf.",
  "Quality Assurance":
    "Prüfe gegen Anforderungen. Nenne Befund, Nachweis, Schwere und Reproduktion.",
  "Knowledge Management":
    "Verdichte Wissen mit Quellen, Geltungsbereich und offenen Widersprüchen.",
  "Intelligence Optimization":
    "Vergleiche Strategien mit identischen Kriterien und gemessenen Ergebnissen.",
  Operations:
    "Koordiniere Übergaben, Prüfpunkte, Rückfallweg und ausstehende Freigaben.",
};
export function duty(role: string, department: string) {
  return (
    duties[role] ||
    (duties[department]
      ? role +
        " · " +
        duties[department] +
        " Beschränke dich auf deinen Teilauftrag und kennzeichne ungeprüfte Ergebnisse."
      : "")
  );
}
