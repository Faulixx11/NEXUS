// Only explicit binary expressions, no eval and no silent calls to a model.
export function calculate(text: string) {
  const parts =
    /^\s*([+-]?\d{1,12}(?:[.,]\d{1,8})?)\s*([+*/×÷-])\s*([+-]?\d{1,12}(?:[.,]\d{1,8})?)\s*=?\s*$/.exec(
      text,
    );
  if (!parts) return;
  const a = Number(parts[1].replace(",", ".")),
    b = Number(parts[3].replace(",", "."));
  const n =
    parts[2] === "+"
      ? a + b
      : parts[2] === "-"
        ? a - b
        : "×*".includes(parts[2])
          ? a * b
          : a / b;
  return !Number.isFinite(n)
    ? "Division durch null ist nicht definiert."
    : Math.abs(n) > Number.MAX_SAFE_INTEGER
      ? "Außerhalb des lokalen Genauigkeitsbereichs."
      : String(Number(n.toPrecision(15))).replace(".", ",");
}
export function findPrevious(
  chats: any[],
  text: string,
  project: string,
  agent: string,
) {
  if (text.trim().length < 12) return;
  for (const c of chats) {
    if (c.project !== project || c.agent !== agent || c.archived) continue;
    for (let i = c.messages.length - 1; i > 0; i--) {
      const answer = c.messages[i],
        ask = c.messages[i - 1];
      if (
        answer.rating === 1 &&
        answer.role === "assistant" &&
        ask.role === "user" &&
        ask.content.trim() === text.trim()
      )
        return c.id;
    }
  }
}
