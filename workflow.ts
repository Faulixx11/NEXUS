export const blocks = {
  quality: "Bewertungen zählen",
  pending: "Offene Checklisten aus Antworten",
  failures: "Fehlgeschlagene Läufe zählen",
  research: "Rechercheberichte zählen",
  issues: "Nur bei offenen Punkten oder Fehlern fortfahren",
  inbox: "Bericht im lokalen Postfach ablegen",
};
export type Block = keyof typeof blocks;
export function validateSteps(steps: unknown): Block[] {
  if (
    !Array.isArray(steps) ||
    !steps.length ||
    steps.length > 6 ||
    new Set(steps).size !== steps.length ||
    steps.some((k) => typeof k !== "string" || !Object.hasOwn(blocks, k)) ||
    (steps.includes("inbox") && steps.at(-1) !== "inbox") ||
    ["issues", "inbox"].includes(steps[0]) ||
    (steps.includes("issues") &&
      !steps
        .slice(0, steps.indexOf("issues"))
        .some((s) => ["quality", "pending", "failures"].includes(s)))
  )
    throw Error(
      "Mit Analyse beginnen, Bedingung nach einer Problemprüfung, Postfach nur am Ende. Keine doppelten Schritte.",
    );
  return steps;
}
