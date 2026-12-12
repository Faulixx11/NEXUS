# Installation und Datenübernahme

1. Bisherige NEXUS-Version beenden, auch in anderen Fenstern. Alten Programmordner und dessen kompletten Ordner .local behalten. Das neue Paket separat entpacken. Node.js 24 LTS oder 26 installieren.
2. START-NEXUS.cmd starten. Beim ersten Start im gleichen Ordner wird .local/nexus.sqlite automatisch über eine SQLite-Sicherung importiert. Weitere benachbarte Ordner mit Namen NEXUS* werden im direkten Elternordner berücksichtigt. Bei mehreren Treffern oder fremdem Ordner die gewünschte Nummer wählen. Enter bricht ab. Für einen anderen Altbestand vor dem ersten Start im neuen Programmordner die Eingabeaufforderung verwenden.

```cmd
set "NEXUS_IMPORT=C:\Alter Ordner\.local\nexus.sqlite"
START-NEXUS.cmd
```

3. Vor der Weiterarbeit frühere Chats und Projekte prüfen. Die aktive Datenbank liegt unter %LOCALAPPDATA%\NEXUS, auf Linux unter ~/.local/share/nexus oder $XDG_DATA_HOME/nexus. Die Datei current.json wählt die aktive Datenbank. Sobald diese besteht, wird sie unabhängig vom Programmordner weiterverwendet. NEXUS_DATA_DIR überschreibt den Datenordner ausdrücklich für Tests. Registrierung und Verschlüsselung bleiben unter ~/.nexus-auth.
4. STOP-NEXUS.cmd fordert den laufenden lokalen Server zum Beenden auf. Vorher laufende Aufgaben abschließen. Erst nach Ende des Serverprozesses aktualisieren. DIAGNOSE-NEXUS.cmd erzeugt diagnose.json im Datenordner. Die Diagnose prüft lokal gespeicherte Freigaben und CLI-Verfügbarkeit. Den aktuellen Modellkatalog separat in der Oberfläche laden. update.json protokolliert die letzte Öffnung und den Namen der Sicherung.
5. Vor jedem produktiven Start mit vorhandener Datenbank entsteht unter backups eine geprüfte SQLite-Sicherung inklusive aller bestätigten WAL-Transaktionen. Auch die Sicherung aus der Oberfläche ist ein persönlicher Datenexport. Alte Sicherungen selbst verwalten. Diese Dateien enthalten persönliche Inhalte im Klartext und gehören niemals in Supportarchive. Externe Projektdateien, Anhänge, Artefakte und Anmeldedaten sind nicht Bestandteil der SQLite-Sicherung.

## Wiederherstellung und Rollback

Bei gestopptem Server im Programmordner ausführen und den Dateinamen ersetzen.

```cmd
node storage.ts restore "%LOCALAPPDATA%\NEXUS\backups\DATEINAME.sqlite"
```

Nur eigene vertrauenswürdige Sicherungen auswählen. Die bestehende Datenbank wird zuerst gesichert. Eine neue Datei wird geprüft, migriert und aktiviert. Die alte Datei bleibt erhalten. Bei einem inkompatiblen Schema oder einer fehlerhaften Übernahme bleibt die bisherige Auswahl erhalten. Für einen Rückwechsel zur ursprünglichen Fassung den erhaltenen alten Ordner starten. Spätere Änderungen sind dort nicht enthalten.
