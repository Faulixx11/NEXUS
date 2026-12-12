0.5.0 · 47 Tests, Chromium ui/reload/source-ui lokal bestanden. Testanbieter für Team und Authentifizierung. Windows und Kontoverbrauch nicht verifiziert. Siehe README.

# 0.4.0 · [Systemaudit und Abnahme](docs/audit-04.md)

## Neu in 0.3.0

- Executive Chat → Einfach blendet Modellnamen aus. Es gelten weiterhin die Planlimits. CEO Plus erzeugt abhängig von Stichwörtern ein bis vier Fachchats, Requirements Auditor und CEO. Vor dem Start werden Rollen und Zahl der Modellanfragen angezeigt. Pro Rolle unter Model Intelligence Vorgaben setzen. Auch der Reviewer darf dasselbe Modell nutzen.
- Beispiel für fünf Anfragen bei ausreichendem Budget im CEO-Chat „Entwirf Software, Design und Lernübungen für ein Vokabeltraining. Definiere messbare Abnahmekriterien.“ Ergebnisse unter Mission Control. Die lokale Textprüfung unter Automations ist optional.
- Optionales Crossref-Feld in CEO Plus sendet nur den eingegebenen Suchbegriff an Crossref. DOI-Metadaten fließen in die wissenschaftliche Teilaufgabe ein. Keine Volltextprüfung. Quellen im Chat liest PDF-Text, DOCX und Bilder mit lokaler Texterkennung. Vor dem Senden Vorschau prüfen.
- Model Intelligence → Modelllabor startet nach Bestätigung zwei GPT-Aufrufe. Feedback-Routing ist abschaltbar und bevorzugt passende Modelle ab drei Bewertungen mit mindestens 75 % positivem Feedback. Keine statistische Signifikanz oder Änderung von Programmcode.
- Coding Workspace prüft bis zu vier Dateien gemeinsam auf grundlegende statische Regressionen. Keine Ausführung fremder Projektbefehle. Vor dem Schreiben Diff prüfen und sichern. Rücknahme nur in der Sitzung, keine atomare Garantie bei Absturz.
- Folgeupdates mit [UPDATE-NEXUS.cmd](docs/updater.md) und synchronisiertem Drive-Ordner. Keine automatische Fernwartung. Nur das Release synchronisieren, keine lokalen Daten.

Linux: 30 Tests, Build, Browserläufe ui, reload und source-ui bestanden. Windows, echter Plan und Modellvergleich offen.

# NEXUS 0.2.0 · Stand der Entwicklung Richtung 2.0

| Bereich | 0.1 | 0.2 und Nachweis |
|---|---|---|
| Windows | DPAPI-Lesefehler, ortsabhängige Daten | Console.In korrigiert, getrennte Daten, Instanzschutz, Diagnose und Stop. Migration mit WAL, Backup und Restore unter Linux geprüft |
| Chat | Aktiver Chat geht beim Reload verloren | Chat, Entwürfe, Pins, Optionen und Scrollposition pro Browser. Reload und Neustart im Browserlauf geprüft |
| Ausführung | Browserabbruch beendet Anfrage | Server führt weiter aus, SQLite speichert Zwischenstände, SSE meldet Änderungen. Bei Prozessabbruch manueller Neustart des betroffenen Schritts |
| CEO-Team | Einzelchats ohne Mission | Ein persistenter Auftrag mit zwei fachlichen Teilchats und CEO-Zusammenführung. Teilwiederholung behält Erfolg. tests/runs.test.ts |
| Steuerung | Gemeinsames Modell und globale Sperre | Entscheidung pro Schritt nach Katalog, gewünschter Stufe, Modus und Aufgabenmerkmalen. Manuelle Auswahl hat Vorrang. FIFO mit 1–2 aktiven KI-Schritten, höchstens sechs offene Aufträge. Aufrufbudget inklusive Wiederholungen und Zeitlimit pro Start |
| Software | Beratung | Git-Projekt lesen, einen Dateientwurf manuell oder per Codex erstellen, Diff, JS/JSON-Prüfung, gezielte Freigabe und Rücknahme. Git-Testprojekt mit echter Datei, Modellvorschlag simuliert |
| Wissen | FTS5 mit Quellen | Auch Spezialisten können freigegebenes Wissen passend zum Profil und Projekt abrufen |
| Ressourcen | Audit | Startversuche, Laufzeiten, gemeldete Tokens und manuelle Messpunkte. Keine Umrechnung in Plus-Prozente |

## Abnahme auf Linux

Node 24.22.3, TypeScript und Vite erfolgreich, zwei Lucide-Bundlerhinweise. npm test bestanden mit 24 Tests, kein Fehler und kein Skip. Der echte lokale Codex-Prozess bestätigte Katalog und schreibgeschützten Thread. tests/ui.mjs prüfte 15 Bereiche, schmale Ansicht, manuellen Chat und Textmission. tests/reload.mjs prüfte simulierte Inferenz während Reload, Neustart, CEO-Team und Dateiänderung mit Freigabe und Undo. Bei Erstläufen trafen Selektoren versteckte oder mehrdeutige Texte. Nach Korrektur liefen beide Prüfungen durch. Bilder team-test und diff-test zeigen Testdaten.

Die erfolgreiche bisherige Windows-Anmeldung und GPT-6.3 Astra Low sind Nutzerangaben. Diese Version braucht eine eigene Windows- und Kontoprüfung. Kein echter Inferenzverbrauch durch die Tests. Die Restquote der Entwicklungsumgebung ist unbekannt. Drei Entwicklungsagenten für Speicher, Workspace und Chat. Hauptagent für Aufträge, Integration und Abnahme.

## Grenzen

Feste Teamstruktur mit fachlicher Rollenauswahl. Keine frei rekursiven Agentengraphen. Live-Signale laden den aktuellen Datenstand nach. Lange Verläufe und alle Aufträge werden noch vollständig geladen. Keine garantierte Wiederaufnahme mitten im Modellstream. Der lokale Textprüfer hat einen eigenen Scheduler. Die Freigabe prüft eine Datei im gewählten Projekt, keine isolierten Multi-Datei-Worktrees. Rücknahme gilt für die letzte Änderung je geöffneter Projektsitzung. Kein automatischer Build des Zielprojekts. Keine automatischen Veröffentlichungen, trainierten Router, unbeaufsichtigten Experimente, Bildgenerierung oder gehosteten Recherchewerkzeuge. Siehe NEXT_ACTION.md.
