# Quellen und Grenzen

Am 12.12.2026 wurden die offiziellen Entwicklerseiten und die Abstracts der nachstehenden Primärarbeiten abgerufen. Die Literaturauswertung ist auf die Abstracts begrenzt. Es gab keine Replikation und keinen Plus-Benchmark.

- [RouteLLM](https://arxiv.org/abs/2406.18665) berichtet in bestimmten Paarvergleichen über mehr als halbierte Kosten mit präferenzbasiertem Routing. Modelle und Aufgabenverteilung sind nicht mit dem unbekannten Kontokatalog gleichzusetzen.
- [FrugalGPT](https://arxiv.org/abs/2305.05176) untersucht Modellkaskaden und berichtet in einzelnen Versuchen bis zu 98 Prozent Kostenreduktion. Wiederholte Anfragen verbrauchen auch Planressourcen. NEXUS eskaliert nicht automatisch.
- [ReAct](https://arxiv.org/abs/2210.03629) koppelt Handlungen mit Beobachtungen. Die berichteten Ergebnisse in ALFWorld und WebShop sagen nichts über die Zuverlässigkeit lokaler Softwareänderungen aus. Externe Resultate brauchen eigene Nachweise.
- [Reflexion](https://arxiv.org/abs/2303.11366) berichtet 91 Prozent pass@1 auf HumanEval. Feedbackqualität und Benchmark begrenzen die Übertragung. Wissenseinträge müssen explizit bestätigt werden.
- [Why Do Multi-Agent LLM Systems Fail?](https://arxiv.org/abs/2503.13657) untersucht Fehler mehrerer Agentensysteme. Getrennte Aufträge und eine Abbruchgrenze reduzieren die Zahl der Übergaben. Ihr Nutzen wurde hier nicht quantifiziert.

Für spätere A/B/C-Vergleiche identische Aufgaben und Akzeptanztests, gleiche Ausgangsdaten, vorab festgelegtes Aufrufbudget, zufällige Reihenfolge und verblindete Prüfung verwenden. Dauer, Fehlschläge, Wiederholungen, Eingriffe und gemeldete Nutzung separat erfassen. Tokenzahlen lassen sich nicht in Plus-Prozente übersetzen.

## Offizielle Schnittstellen

[SIWC](https://developers.openai.com/siwc) · [Lokale Anwendungen](https://developers.openai.com/siwc/token-sharing-open-source) · [Anmeldung](https://developers.openai.com/siwc/token-sharing-open-source/sign-in) · [Profile](https://developers.openai.com/siwc/token-sharing-open-source/profiles-and-sessions) · [Inferenz](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) · [Codex](https://developers.openai.com/siwc/token-sharing-open-source/codex-app-server) · [Fehler](https://developers.openai.com/siwc/token-sharing-open-source/errors-and-recovery) · [Grenzen](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations) · [Cookbook](https://developers.openai.com/cookbook/articles/sign-in-with-chatgpt) · [Planbedingungen](https://help.openai.com/en/articles/20001542-using-your-chatgpt-plan-in-other-apps-and-sites) · [Plattform](https://developers.openai.com/blog/codex-as-a-platform) · [CLI](https://github.com/openai/codex) · [Codex-Plan](https://help.openai.com/en/articles/11369540-using-codex-with-your-chatgpt-plan)
