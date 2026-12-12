# Systemaudit 0.4.0 · 12. Dezember 2026

Lokale Einzelplatzanwendung, modularer Node-Prozess, SQLite mit FTS5, React. Die folgenden Ergebnisse beziehen sich auf den geprüften Quellstand. Ziele wie 99,9 % Verfügbarkeit oder 98 % Erfolgsquote sind nicht gemessen.

| Priorität aus dem Auftrag | Nachweis | Grenze und nächste Abnahme |
|---|---|---|
| 1 Bestand und Benchmarks | 43 automatisierte Tests, drei Chromium-Skripte, Modelllabor | Keine Leistungsstichprobe. Vergleich A/B/C mit identischen Eingaben, blind bewerteten Ergebnissen und genehmigtem Budget offen |
| 2 Steuerung | runs.ts und intelligence.ts, Rollenaufträge und Abhängigkeiten, Prüfer und CEO | Regelbasiert. Keine unbegrenzte Delegation oder autonome Projektimplementierung |
| 3 Monitoring | RunPanel, Meldungen, Versuche, Dauer, verfügbare Tokens, Kontextzeichen | Kosten und Restkontingent unbekannt. Zeichen sind keine Token oder Prozente |
| 4 Sicherheit | Loopback, Origin, Sitzung, Windows DPAPI für Anmeldung, geprüfte Dateivorschläge | SQLite und Browserdaten lokal im Klartext. Keine Mandantenisolierung oder Ausführung beliebigen Projektcodes |
| 5 Kontext | context.ts, Deduplizierung, aktuelle und passende ältere Ausschnitte. 6000/14000/24000/40000 Zeichen bei Eco/Standard/Performance/Maximum | Nur vorherige Nachrichten des Hauptchats. Aktuelle Anfrage bleibt vollständig. Fachrollen sehen bis zu vier Ausschnitte. Grenzen können Hinweise abschneiden |
| 6 Routing | Lokale Rechnung im Auto-Modus, Hinweis auf gleiche hilfreiche Antwort im Profil und Projekt, Feedback-Regel | Keine semantische Cache-Garantie. Frühere Antworten vor Wiederverwendung prüfen |
| 7 Gedächtnis | Lokaler Journalindex, Archiv, Löschtrigger, Projektfilter, manuell verifiziertes Wissen | Keine automatische Faktenbestätigung, Vektorsuche oder Synchronisation zu ChatGPT |
| 8 Qualität | Separate Auditor-Rolle, Belege und lokale Prüfungen, statische Dateitests | Kein Beweis der Faktentreue. Unabhängige Regressionstests im Zielprojekt offen |
| 9 Automation | Persistente Arbeitsschritte und Vorschläge aus offenen Checklisten mit Quellenverweis | Fortsetzung per Entwurf. Keine Hintergrundarbeit bei ausgeschaltetem Rechner |
| 10 Selbstoptimierung | Modellbewertungen und rücksetzbare Versionen für drei Regelbereiche | Keine Änderung von Modellgewichten oder produktivem Code. Kontrollen für Prompt-Versionen und belastbare Langzeitvergleiche fehlen |

## Risiken und Reihenfolge

1. Windows-Abnahme auf Testdaten, Wiederherstellung und Updates, dann erst echtes Konto. Ohne GitHub-Schreibrechte kein Remote-Release. Vor Updates alle Server stoppen und sichern.
2. Speicherbedarf unter Last messen. Die Zustandsabfrage liefert noch den ganzen Chatbestand an den lokalen Browser. Pagination und inkrementelle Übertragung vor Mehrbenutzerbetrieb.
3. Isolierte Projekt-Testumgebung, Rechte für einzelne Werkzeuge und unabhängige Abnahme mit Testartefakten. Bei Fehler keine Veröffentlichung.
4. Überwachte Vergleichsläufe erst nach Freigabe. Gleicher Projektstand und Kriterien, Laufzeit, gemeldete Tokens, Eingriffe, bestandene Tests und Nutzerurteil getrennt protokollieren.
