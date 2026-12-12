# NEXUS
Node 24 ESM mit nativer TypeScript-Ausführung. Frontend über Vite. npm ci --ignore-scripts, npm run build, npm test. Browserlauf laut README. Keine Produktivdaten in Tests.
server.ts begrenzt Loopback und Sitzungen. core.ts verwaltet Chat, Audit und Routing. gpt.ts und codex.ts kapseln Provider. team.ts begrenzt Delegation, missions.ts enthält den lokalen DAG. company.ts verwaltet FTS und Profile.
Keine Secrets, Chats, Builds oder lokalen Daten versionieren. Keine API-Schlüssel, Credits, Toolrechte oder Veröffentlichungen automatisch aktivieren. Prüfstände in den beiden JSON-Matrizen aktualisieren und Kontotests von Testdaten trennen.
