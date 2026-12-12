# ChatGPT lokal verbinden

Stand der Prüfung 12.12.2026. Nur für eine lokale persönliche Installation. Eine NEXUS-Instanz pro Betriebssystemkonto betreiben. Der Callback muss im Browser auf demselben Rechner erreichbar sein.

1. In [ChatGPT → Nutzung](https://chatgpt.com/settings/usage) prüfen, dass Apps keine zusätzlichen Credits verbrauchen dürfen. NEXUS aktiviert keine Credits und hat keinen API-Key-Fallback. Bereits erteilte Guthabenfreigaben werden anbieterseitig verwaltet und sind für NEXUS nicht verlässlich erkennbar.
2. In NEXUS „Continue with ChatGPT“ wählen. Im Systembrowser die Domain auth.openai.com, Konto, Workspace, App-Name NEXUS und Freigabe prüfen. Keine Tokens kopieren. Der einmalige Loopback-Callback läuft nach fünf Minuten ab.
3. Nach erfolgreicher Rückkehr den Status aktualisieren. Ohne Planfreigabe bleibt Inferenz gesperrt. Region, Kontostatus, Alter, Workspace und Richtlinien entscheiden über die tatsächliche Zulassung. Bei Ablehnung keine weiteren Versuche zur Umgehung unternehmen.
4. Ein Modell aus dem aktuellen Kontoangebot wählen. Nur bei gewünschter Nutzung einen kurzen Test wie „Antworte mit Hallo“ senden. Ein katalogisiertes Modell ist keine Zugriffsbestätigung. Erst eine abgeschlossene Antwort bestätigt diesen konkreten Aufruf. Bei 429 die Nutzungseinstellungen prüfen.
5. Abmelden versucht den Widerruf des Refresh-Tokens. Bei unbestätigtem Widerruf zusätzlich in ChatGPT trennen. Die Registrierung und Host-ID bleiben für erneutes Anmelden erhalten. Lokale Chats und Projektdaten sind vom Konto unabhängig und bleiben auf dem Rechner.

## Technische Grenzen

Der Adapter verwendet dynamische Registrierung, PKCE S256, State, Nonce, OIDC Discovery und RS256-Signaturprüfung. Er speichert die verifizierte Zuordnung, Access- und Refresh-Token atomar unter ~/.nexus-auth, unter Windows mit DPAPI CurrentUser über Windows PowerShell, unter Unix im Klartext mit 0700/0600. Keine ID-Token-Hints im Browser. Kontoauswahl erfolgt erneut über den Anbieter. Erneuerung ist innerhalb eines Prozesses serialisiert. Keine prozessübergreifende Sperre. Nur vertrauenswürdige lokale Benutzer und Programme zulassen. Das Löschen der Kontoablage wirkt nicht als serverseitiger Widerruf.

GET /v1/models wertet sichtbare slugs aus. Reasoning-Optionen werden nur übernommen, falls der Katalog sie im erwarteten Format liefert. POST /v1/responses nutzt ein Text-Array mit lokalem Verlauf, stream=true und store=false. Kein previous_response_id, keine serverseitigen Conversations, keine ChatGPT-Chat-Synchronisierung. Nur ein response.completed mit vollständigem Status und Text gilt als erfolgreicher Transport. Die inhaltliche Qualität muss separat geprüft werden.

Automatischer Test in tests/gpt.test.ts mit echtem Loopback und simulierten OAuth-, Katalog- und Inferenzantworten. Keine Live-Verbindung, kein Nachweis zur Windows-Ausführung.

## Geprüfte Quellen

- [Übersicht](https://developers.openai.com/siwc) und [lokale Open-Source-Apps](https://developers.openai.com/siwc/token-sharing-open-source)
- [Anmeldung](https://developers.openai.com/siwc/token-sharing-open-source/sign-in) und [Sitzungen](https://developers.openai.com/siwc/token-sharing-open-source/profiles-and-sessions)
- [Modelle und Inferenz](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference), [Codex](https://developers.openai.com/siwc/token-sharing-open-source/codex-app-server), [Fehler](https://developers.openai.com/siwc/token-sharing-open-source/errors-and-recovery) und [Vorschaugrenzen](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations)
- [Cookbook](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt) und [Nutzung in anderen Apps](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites)
