# NEXUS 0.7.0 · 13. Dezember 2026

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
# NEXUS 0.5.0 · Lokaler Arbeitsbereich

[Windows-Starter laden](https://github.com/Faulixx11/NEXUS/raw/refs/heads/main/docs/NEXUS-Starter.zip) · [Einrichtung](docs/sync.md) · [Anmeldung](docs/auth.md)

**Erster Start** – Node.js 24 LTS oder 26 und Git für Windows installieren. Ältere Installation sichern und stoppen. Starter entpacken und START-GITHUB.cmd öffnen. Quelle und Änderungen prüfen. J bestätigt die Installation. Anschließend den Start bestätigen. Bei weiteren Starts dieselbe Datei benutzen. Ohne Git lässt sich das Repository als ZIP laden und über START-NEXUS.cmd starten. Keine Anmeldung für lokale Aufgaben nötig.

Die Anwendung läuft auf http://127.0.0.1:4317/. GitHub verteilt den Programmcode. Die lokalen Daten, Chatverläufe und Anmeldungen gehören niemals in dieses öffentliche Repository.

## Erster Teamauftrag

Im Executive Chat einen CEO-Chat wählen. Als Beispiel „Entwickle ein Design für eine Lern-App und entwirf Software und Tests.“ eingeben. Auto erkennt mehrere Fachgebiete anhand von Regeln und schlägt eine Aufteilung vor. Alle Plananfragen vor dem Start prüfen. Fachrollen erhalten ausgewählte Chatabschnitte. Pro Rolle lässt sich unter Model Intelligence eine Runtime vorgeben.

| Auswahl | Verarbeitung |
|---|---|
| Auto | Einfache Rechnungen lokal, Teamvorschlag im CEO-Chat, sonst Einzelanfrage |
| Einfach | GPT über den Plan mit automatischer Modellwahl und wählbarer Denkstufe. Planlimits gelten |
| CEO Plus | Rollen-Chats, abhängige Arbeitsschritte, Audit und CEO. Bei Repository-Aufträgen können GPT und Codex gemeinsam arbeiten |
| ChatGPT-Team | Erstellt lokale Teilchats und Übergabeaufträge. Je Schritt Auftrag kopieren, in ChatGPT selbst absenden und Ergebnis übernehmen. Kein automatischer Modellaufruf in NEXUS |
| Manuell | Einzelnen Auftrag lokal hinterlegen und in einer anderen Anwendung bearbeiten |

Conversations gruppiert lokale Chats nach GPT, Codex, manueller Übergabe und lokalen Gesprächen. ChatGPT und Codex erhalten keine nativen Ordner. Das Gesprächsjournal indiziert lokale Nachrichten. Für spätere Modellanfragen relevante Fakten gesondert bestätigen. Ein ausgeführter Modellaufruf belegt keine fachliche Korrektheit.

## Frühere Funktionen

- Auto und 42 × 11 ausprobieren. Die Rechnung bleibt lokal. Einfach nutzt weiterhin ein Modell aus dem Plan. Für native ChatGPT-Chats den externen Link nutzen.
- Second Brain → Gesprächsjournal durchsucht frühere und neue lokale Nachrichten auch im Archiv. Bestätigtes Wissen separat pflegen.
- Im CEO-Chat CEO Plus wählen und folgende zwei Zeilen einfügen. Arbeitsplan vor dem Senden aufklappen.

      @Software Architect: Entwirf eine lokale Vokabelverwaltung
      @Test Engineer: Definiere Regressionstests für den Entwurf

- Der Auditor prüft die Entwürfe. Der CEO führt sie zusammen. Offene Markdown-Checklisten aus Antworten erscheinen in Mission Control unter Weiterarbeiten. Fortsetzen erzeugt einen bearbeitbaren Entwurf.
- Model Intelligence → Regelverlauf ermöglicht die Rückkehr zu einer früheren Konfiguration.

## Neu in 0.3.0

- Executive Chat → Einfach blendet Modellnamen aus. Es gelten weiterhin die Planlimits. CEO Plus erzeugt abhängig von Stichwörtern ein bis vier Fachchats, Requirements Auditor und CEO. Vor dem Start werden Rollen und Zahl der Modellanfragen angezeigt. Pro Rolle unter Model Intelligence Vorgaben setzen. Auch der Reviewer darf dasselbe Modell nutzen.
- Beispiel für fünf Anfragen bei ausreichendem Budget im CEO-Chat „Entwirf Software, Design und Lernübungen für ein Vokabeltraining. Definiere messbare Abnahmekriterien.“ Ergebnisse unter Mission Control. Die lokale Textprüfung unter Automations ist optional.
- Optionales Crossref-Feld in CEO Plus sendet nur den eingegebenen Suchbegriff an Crossref. DOI-Metadaten fließen in die wissenschaftliche Teilaufgabe ein. Keine Volltextprüfung. Quellen im Chat liest PDF-Text, DOCX und Bilder mit lokaler Texterkennung. Vor dem Senden Vorschau prüfen.
- Model Intelligence → Modelllabor startet nach Bestätigung zwei GPT-Aufrufe. Feedback-Routing ist abschaltbar und bevorzugt passende Modelle ab drei Bewertungen mit mindestens 75 % positivem Feedback. Keine statistische Signifikanz oder Änderung von Programmcode.
- Coding Workspace prüft bis zu vier Dateien gemeinsam auf grundlegende statische Regressionen. Keine Ausführung fremder Projektbefehle. Vor dem Schreiben Diff prüfen und sichern. Rücknahme nur in der Sitzung, keine atomare Garantie bei Absturz.
- Folgeupdates mit [UPDATE-NEXUS.cmd](docs/updater.md) und synchronisiertem Drive-Ordner. Keine automatische Fernwartung. Nur das Release synchronisieren, keine lokalen Daten.

**Update einer bestehenden Installation**  
Alten Server mit Strg+C beenden. Den alten NEXUS-Ordner mitsamt .local behalten. Das neue ZIP separat entpacken. Den enthaltenen Ordner NEXUS-0.5.0 am besten direkt neben den bisherigen NEXUS-Ordner legen. Die Ordner .nexus-auth und .local enthalten persönliche Daten. Sie gehören nicht in Uploads.

1. Mit Node.js 24 LTS oder 26 START-NEXUS.cmd doppelklicken. Das fertige Paket enthält dist. Es startet direkt ohne npm. Andere Node-Versionen prüft der Starter nicht.
2. Bei der Übernahme den richtigen Pfad anhand von Datum und Ordner auswählen. Falls der bisherige Ordner woanders liegt, vor dem Start [Update-Anleitung](docs/update.md) lesen. Für bereits neu angelegte leere Datenbanken die Restore-Anleitung mit dem Pfad zur bisherigen .local/nexus.sqlite verwenden.
3. http://127.0.0.1:4317/ öffnen, falls der Browser nicht aufgeht. Prüfe Chats, Projekte und unter Integrations den Status der bisherigen Anmeldung. Nur bei Bedarf neu anmelden. Zusätzliche App-Credits in https://chatgpt.com/settings/usage ausgeschaltet lassen.
4. DIAGNOSE-NEXUS.cmd prüft den lokalen Zustand. STOP-NEXUS.cmd beendet den Dienst. Vorher Aufträge abschließen. Sicherungen liegen im Datenordner unter backups. Windows schützt die Anmeldung mit DPAPI. SQLite, Exporte und Browserentwürfe sind unverschlüsselt. Nur auf einem vertrauenswürdigen Einzelplatz nutzen.

## Arbeiten

- Executive Chat für Gespräche. Optionen für Modell und Reasoning. Auto wechselt bei technischen Schlüsselwörtern zu Codex. Der vorherige Chattext wird mitgegeben. Textanhänge werden eingefügt.
- Mission Control → Neue CEO-Mission. Nach Bestätigung bearbeiten zwei Spezialisten den Auftrag. Der CEO führt die Ergebnisse zusammen. Unter Mission Control einzelne Schritte, Laufzeiten und Bericht prüfen. Erfolgreiche Schritte bleiben bei Wiederholung erhalten. Fortsetzung nur solange der Chat unverändert ist.
- Resource Center begrenzt KI-Schritte. Für sparsamen Betrieb Eco und Einzelchat verwenden. Das Team benötigt drei Aufrufe. Die getrennte lokale Textprüfung benötigt keinen.
- Coding Workspace benötigt Git und ein bestehendes vertrauenswürdiges lokales Repository mit Commit. Den absoluten Pfad angeben, Datei wählen, bearbeiten oder nach Inhaltsprüfung Codex-Vorschlag anfordern. Dieser übermittelt den sichtbaren Dateiinhalt und speichert ihn im Chat. Diff prüfen, einzeln freigeben, Tests im Zielprojekt selbst prüfen. Die letzte Änderung kann bei unveränderter Datei in derselben Projektsitzung zurückgenommen werden.
- Im Agent Studio den Wissensabruf pro Profil aktivieren. Nur bestätigte Einträge aus dem passenden Projekt und Profil werden abgerufen.

## Entwicklung

npm ci --ignore-scripts, npm run build, npm test. npm start für den regulären Betrieb. npm run demo für Beispieldaten auf 4318. Browserprüfungen mit Chromium über node tests/ui.mjs bei aktivem Demo-Server und node tests/reload.mjs für einen eigenen temporären Server. CHROME kann auf das Browserprogramm zeigen. Projektstatus in PROJECT_STATE.md.
