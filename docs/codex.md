# Codex in NEXUS

Für technische Textanalysen verwendet NEXUS den offiziellen [Codex app-server mit Plan-Provider](https://developers.openai.com/siwc/token-sharing-open-source/codex-app-server). Die [App-Server-Schnittstelle](https://developers.openai.com/codex/app-server/) unterstützt strukturierte Ereignisse und Unterbrechungen. Deshalb wurde sie gegenüber einer Auswertung von Terminaltext bevorzugt. Das [SDK und der Harness](https://developers.openai.com/blog/codex-as-a-platform) sind Alternativen, in diesem Stand ohne eigene Integration.

## Einrichtung und Prüfung

1. Optional den [offiziellen Client](https://github.com/openai/codex) über `npm install -g @openai/codex` installieren. Die aktuelle Version mit `codex --version` prüfen. Unter Windows unterstützt der Adapter den üblichen npm-Pfad im Benutzerprofil oder eine ausführbare codex.exe im PATH.
2. Im NEXUS-Verzeichnis `node tests/codex.test.ts` ausführen. Der Clienttest wird bei fehlender ausführbarer Datei übersprungen.
3. Über NEXUS die ChatGPT-Planfreigabe erteilen. Eine separate Anmeldung in der Codex CLI ist für diesen Provider unnötig. NEXUS übergibt das kurzlebige Zugriffstoken ausschließlich als ACCESS_TOKEN an den Prozess. Ein neuer Prozess pro Auftrag verwendet den jeweils aktuellen Token. Es gibt keinen API-Key-Fallback und keine automatischen Nachkäufe oder Wiederholungen. Die [gemeinsamen Nutzungslimits](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan) können auch bei fehlgeschlagenen Aufgaben belastet werden.
4. Zum ersten Kontotest Codex und ein Modell aus dem Kontokatalog wählen, etwa „Erkläre die Ausgabe von [1,2].map(x => x+1)“. Nur ein vollständig abgeschlossener Turn mit Text bestätigt die konkrete Anfrage.

## Geprüfter Umfang

Unter Linux mit codex-cli 0.172.0-alpha.2 wurden die Typen über `codex app-server generate-ts` abgeglichen. Der lokale Test startete einen echten Prozess über stdio, führte initialize, initialized, model/list und thread/start aus und prüfte den ausgewählten Provider sowie den schreibgeschützten Sandbox-Modus ohne Werkzeugnetzwerk. Der gebündelte Katalog enthielt 11 sichtbare Modelle. Der Kontozugang blieb ungeprüft. Status- und Fehlerprüfungen verwenden zusätzlich Testdaten.

turn/start, item/agentMessage/delta, turn/completed und turn/interrupt sind implementiert. Die Prüfung mit angemeldetem Konto und der Windows-Test stehen aus. Nur completed ohne Fehler und mit Text gilt als erfolgreicher Turn. Freigabeanfragen werden abgelehnt. Die Sitzung läuft in einem leeren temporären Verzeichnis mit eigenem CODEX_HOME, deaktivierten Shell-Werkzeugen und ohne Projektanbindung. Der schreibgeschützte Modus allein garantiert keine vollständige Dateisystemisolation. Es gibt keine Freigabe für Repository-Arbeit, Tests, Änderungen oder Veröffentlichungen. Fortsetzungen nutzen den lokalen NEXUS-Textverlauf. Ephemere Threads sind nach Prozessende nicht über thread/resume wiederherstellbar.

## Lokaler Coding Workspace

Git muss im PATH stehen. Absoluten Pfad eines vertrauenswürdigen lokalen Klons mit eigenem .git-Ordner und mindestens einem Commit angeben. Der Workspace listet bis zu 1.000 versionierte Quell- und Textdateien, sechs Commits und lokale Branches. Versteckte Dateien, Verlinkungen, NEXUS selbst und bestimmte sensible Dateinamen sind gesperrt. Die Dateiauswahl erkennt keine Geheimnisse im Inhalt. Vor manueller Übertragung in einen Chat den Inhalt selbst prüfen.

Der Entwurf bleibt bis zur Freigabe vom Arbeitsbaum getrennt. NEXUS prüft Größe und Textformat, bei JSON die Syntax und bei JavaScript die Syntax mit Node --check. Der Diff zeigt den gesamten geänderten Abschnitt zwischen gemeinsamem Anfang und Ende. Die Freigabe ist an Projekt, Datei und Vorschau gebunden. Geänderte Ausgangsdaten oder HEAD blockieren die Übernahme. Die letzte Übernahme lässt sich in derselben geöffneten Sitzung zurücknehmen, solange keine weitere Änderung erfolgt. Beim Neustart gehen die im RAM gehaltenen Rücknahmedaten verloren. Vorher sichern und nicht parallel an derselben Datei arbeiten.

Der Projektzugriff erfolgt lokal durch NEXUS. Codex erhält weiterhin keinen Verzeichniszugriff. Keine automatischen Builds, Projekttests, Commits, Worktrees oder Veröffentlichungen. Der Integrationstest in tests/workspace.test.ts prüft ein eigenes temporäres Git-Repository mit einem bekannten Rechenbeispiel, ohne KI-Inferenz.
