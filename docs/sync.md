# NEXUS aus GitHub unter Windows starten

Benötigt werden Node.js 24 LTS oder 26 und Git für Windows im PATH. Für das öffentliche Repository ist keine GitHub-Anmeldung nötig. Die Anmeldung in NEXUS für die KI-Funktionen ist davon unabhängig.

1. [START-GITHUB.cmd herunterladen](https://raw.githubusercontent.com/Faulixx11/NEXUS/main/START-GITHUB.cmd) und als einzelne CMD-Datei lokal speichern. Die Datei kann direkt als dauerhafter Starter verwendet werden. Windows-Sicherheitshinweise prüfen.
2. Bestehende Nutzer sollten die [Datenübernahme](update.md) vor dem Wechsel abschließen und die Sicherung prüfen. Der öffentliche Starter verwendet einen eigenen Programmordner und behält die bestehenden lokalen Anwendungsdaten bei.
3. Doppelklicken und die Installation mit **J** bestätigen. Git klont den Branch main in `%LOCALAPPDATA%\NEXUS-GitHub\app`. Der Starter prüft unter anderem die mitgelieferte Oberfläche und fragt vor dem Start erneut.
4. Zum Aktualisieren dieselbe Datei öffnen, **J** zum Abruf wählen und die beiden Commit-IDs sowie den Änderungsumfang prüfen. Laufende Aufgaben und NEXUS beenden. Erst ein weiteres **J** übernimmt die Änderung als Fast-Forward.
5. Für den Offline-Start den Abruf mit **N** überspringen und den lokalen Start mit **J** bestätigen. Online-Dienste benötigen weiterhin eine Verbindung.

Der Starter erwartet einen sauberen Branch main mit dem Ursprung `https://github.com/Faulixx11/NEXUS.git`. Lokale Änderungen, abweichende URLs und auseinanderlaufende Historien blockieren das Update. Bei Fehlern den Zustand mit `git status` prüfen. Der Starter führt weder Push noch Reset oder automatische Konfliktauflösung aus. Das Vertrauen gilt den Schreibberechtigten des öffentlichen Repositorys. Commit-Signaturen werden nicht gesondert geprüft.

Alternativ funktionieren die zusammen gespeicherten Dateien `SYNC-NEXUS.cmd` und `sync.ts` mit demselben lokalen Programmordner. Der automatisierte Git-Test verwendet für diese Variante ein temporäres lokales Repository ohne Netzwerk. Beim Einzelstarter werden die eingebetteten Node-Ausdrücke und zentrale Befehle statisch geprüft. Diese Prüfungen ersetzen keinen Windows-Live-Test.
