# NEXUS 0.7.0 · 13. Dezember 2026

Linux mit Node 24 · Build und 59 Tests bestanden. Browserprüfungen mit Chromium. Anbieterantworten im Chat- und Codex-Test simuliert. Windows und Live-Konto offen.

[Direkt im Browser arbeiten](https://faulixx11.github.io/NEXUS/docs/app/) · [Lokale App einrichten](https://faulixx11.github.io/NEXUS/docs/index.html)

## Neu in 0.7.0

- **ORCHESTRA** kann nach Aktivierung im Modelllabor innerhalb derselben Aufgabenklasse und Runtime Rollen anhand von Feedback bevorzugen. Mindestens drei Bewertungen und 75 % positive Rückmeldungen sind erforderlich. Manuelle Auswahl hat Vorrang. Fehler liefern editierbare Korrekturaufträge.
- **FORGE** kann Codex-Threads pro Chat und Konto wieder aufnehmen. Der Zugriff bleibt lesend. Vor dem Übernehmen eines Entwurfs im Coding Workspace lassen sich erwartete und verbotene Textstellen in einer temporären Kopie prüfen. Die echten Tests des Zielprojekts separat ausführen.
- **ATLAS** kann für bis zu drei Wikipedia-Treffer Textstellen und Revisionslinks erfassen und DOI mit Crossref abgleichen. Eine Übereinstimmung belegt die Quellenbeziehung. Methodik und fachliche Aussagen selbst prüfen.
- **STUDIO** unterstützt eigene Tonspuren, drei Seitenverhältnisse und den Austausch von Projekten einschließlich Audio als JSON. Exportformate hängen vom Browser ab. Lokal optional ein PNG über ein selbst eingerichtetes AUTOMATIC1111 mit API auf 127.0.0.1:7860 erzeugen. Nur mit vertrauenswürdigem Modell und Dienst nutzen. Kein automatischer Download.
- **EVOLUTION** vergleicht bei vorgegebener Referenz zwei Antworten auf exakte Übereinstimmung. Der gepaarte McNemar-Test setzt unabhängige Aufgabenpaare voraus. Zwei genehmigte Modellaufrufe je Paar verbrauchen Kontingent. Der Test misst keine allgemeine Modellqualität.
- **FLOW** kombiniert bis zu sechs lokale Bausteine für Bewertungen, Checklisten, Fehler, Berichte, Bedingungen und Postfach. Der Server muss laufen. Verpasste Termine werden gebündelt.
- **Dateibibliothek** speichert unterstützte Exporte bis 100 MiB je Datei mit Version und SHA-256 im jeweiligen Browserprofil (IndexedDB). GitHub Pages und lokale App sind getrennt. Chatlöschung und SQLite-Sicherung umfassen diese Kopien nicht. Vertrauliche Dateien separat löschen und wichtige Ergebnisse extern sichern. Browserdaten löschen entfernt auch die Bibliothek.

**Browser** – Studio mit drei Szenen, bearbeitbaren Titeln, Farben und Zeitpunkten, SVG, PNG und Video über MediaRecorder (MP4 oder WebM je Browser). Dokumente als DOCX, Markdown oder JSON. Statistik für eine Zahlenspalte. Regelbasierter Teamplan. Keine Anmeldung oder Installation. Vor dem Verlassen das Projekt als JSON sichern.

**Windows** – Für dauerhafte Updates START-GITHUB.cmd aufbewahren. Vor Versionswechsel sichern und alten Server beenden. Im Git-Starter den Abruf und die geprüfte Aktualisierung bestätigen. Desktop-Installationen ohne Git benötigen das aktualisierte Paket. GitHub Pages hostet keinen lokalen Server. GPT, Codex, Anmeldung und private Daten bleiben in der lokalen App bzw. gehen bei freigegebenen Anfragen an den jeweiligen Dienst.

- Conversations → Ablage. Ordner mit Eltern und Projekt- oder Rollenregel erstellen, mehrere Chats manuell zuweisen und markieren. Automatische Zuordnung erfolgt aus gespeicherten Regeln. Manuelle Zuordnungen gehen vor.
- Chat → Auftrag & Agenten. Mission Control → Verbrauch vergleichen. Zwei abgeschlossene Läufe mit gleichem Projekt und Text auswählen. Abweichungen der gemeldeten Tokens zeigen Mehr- oder Minderverbrauch. Qualität, Verlauf und Quoten sind separat zu beurteilen.
- Research. Eine bis drei Suchfragen eingeben. Wikipedia und Crossref erhalten die Suchbegriffe. Suchauszüge sind keine Volltextprüfung. Berichte bleiben lokal abrufbar.
- Studio. Die letzte Chatnachricht kann als Dokumententwurf dienen. Downloads und lokale Bibliothek getrennt verwalten. Der Browser muss während der Aufnahme im Vordergrund bleiben.
- Automations → Flow. Lokalen Qualitätsbericht einmalig, täglich oder wöchentlich aktivieren. Verpasste Zeitpunkte werden einmalig zusammengefasst. Keine Modellaufrufe.
- Weitere Bereiche öffnet die Expertenwerkzeuge. Modell und Denkstufe sind pro Gespräch im lokalen Browser gespeichert.

## Abgrenzung

Die neue Version ergänzt die bestehende Anwendung. Offene Abnahmen und Grenzen stehen in NEXT_ACTION.md.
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
Patch 0.7.0 · ZIP über gefilterte Artefakte (unverschlüsselt, inklusive Manifest, max. 100 MiB und 1000 Dateien). Modelllabor zeigt Trefferquotendifferenz und empfiehlt ab 20 Paaren mit p unter 0,05 einen unabhängigen Nachtest. Explorative Schwelle, keine automatische Umstellung. Geprüft mit tests/web.mjs und tests/trials.test.ts.
