# Kontrolliertes Windows-Update

`UPDATE-NEXUS.cmd` verarbeitet eine lokal verfügbare Windows-Ausgabe mit fertiger Oberfläche. Node.js 24 LTS oder 26 genügt. Die Quelle darf ein lokal synchronisierter Google-Drive-Ordner sein. Der Aktualisierer verbindet sich selbst mit keinem Dienst und legt keine Daten in Drive ab.

1. Vor dem ersten Update die bisherige Installation einmal starten und kontrollieren, dass die Übernahme der alten Datenbank abgeschlossen ist. Eine Sicherung erstellen. Laufende Aufträge beenden und NEXUS stoppen.
2. Die gewünschte ZIP in Drive offline verfügbar machen. Nur ein vertrauenswürdiges Paket verwenden. Den SHA-256-Wert mit 64 Hexadezimalzeichen aus der unabhängig erhaltenen Freigabe bereithalten. Ein Prüfwert aus demselben Drive-Ordner allein schützt nicht vor Austausch.
3. Das ZIP auf `UPDATE-NEXUS.cmd` ziehen. Alternativ die CMD doppelklicken und den vollständigen ZIP-Pfad eingeben. Den unabhängigen SHA-256-Wert eingeben und bestätigen.
4. Zum Start eine Verknüpfung auf `%LOCALAPPDATA%\NEXUS-Updates\START-NEXUS.cmd` anlegen. Diese Adresse bleibt bei späteren Updates gleich. Der Aktualisierer startet keine installierte Datei. Die bisherige Ausgabe bleibt verfügbar.

## Rückkehr

NEXUS beenden. `UPDATE-NEXUS.cmd` öffnen, **R** und die gewünschte Versionsnummer aus der lokalen Liste wählen. Die Verknüpfung startet anschließend diese Ausgabe. Für die ursprüngliche Installation vor dem ersten Update deren eigenen Starter verwenden. Die Auswahl betrifft nur das Programm. Ein älteres Programm kann ein neueres Datenbankschema ablehnen. In diesem Fall zunächst zur funktionierenden Ausgabe zurückkehren und [Datenwiederherstellung](update.md) prüfen.

## Paketformat und Grenzen

ZIP bis 64 MiB mit höchstens 3000 Einträgen und 128 MiB entpacktem Inhalt. Ein optionaler gemeinsamer Ordner ist zulässig. Keine Verschlüsselung, Verknüpfungen, ZIP64 oder Sonderdateien. Kompression Store oder Deflate. Die Prüfung erwartet `package.json` mit Namen nexus und numerischer Version x.y.z sowie `START-NEXUS.cmd`, `server.ts` und `dist/index.html`. SHA-256 bindet alle weiteren Dateien. Ein bestandener Hashvergleich ist keine inhaltliche Sicherheitsprüfung. Die Anwendung wird in einem eigenen Versionsordner außerhalb von Anmeldung und Datenbank installiert. Kein automatischer Cloud-Abruf, keine Aktualisierung im Hintergrund und keine automatische Löschung alter Versionen.
