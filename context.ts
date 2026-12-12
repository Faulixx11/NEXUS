type HistoryRow = { role?: unknown; content?: unknown; rating?: unknown };
export type HistoryMetrics = {
  selected: number;
  omitted: number;
  budget: number;
  excerpts: number;
};
export function historyBudget(mode: string) {
  switch (mode) {
    case "Eco":
      return 6000;
    case "Performance":
      return 24000;
    case "Maximum":
      return 40000;
    default:
      return 14000;
  }
}

const ignored = new Set(
  "der die das den dem des ein eine einer und oder von mit für wie ist auf bitte was zur zum the and that this for".split(
    " ",
  ),
);
function terms(text: string) {
  return new Set(
    (text.toLowerCase().match(/[\p{L}\p{N}_]{3,}/gu) ?? []).filter(
      (word) => !ignored.has(word),
    ),
  );
}
function characters(text: string) {
  let length = 0;
  for (const _ of text) length++;
  return length;
}
// Only prior chat text counts towards this budget. The caller appends the entire new request separately.
export function selectHistory(
  rows: HistoryRow[],
  request: string,
  budget: number,
) {
  if (!Number.isSafeInteger(budget) || budget < 0)
    throw Error("Ungültiges Verlaufsbudget");
  const query = terms(request);
  const seen = new Set(["user\0" + request.trim()]);
  for (const row of rows)
    if (row.role === "assistant" && row.rating === -1)
      seen.add("assistant\0" + String(row.content).trim());
  const items = [];
  let total = 0,
    available = 0;
  for (let i = rows.length - 1; i >= 0; i--) {
    const { role, content } = rows[i];
    if (
      (role !== "user" && role !== "assistant") ||
      typeof content !== "string"
    )
      continue;
    const length = characters(content);
    total += length;
    const key = role + "\0" + content.trim();
    if (!content.trim() || seen.has(key)) continue;
    seen.add(key);
    available += length;
    items.push({ role, content, length, index: i, score: 0, match: -1 });
  }
  type Item = (typeof items)[number];
  const picked = new Map<number, { role: string; content: string }>();
  let selected = 0,
    excerpts = 0,
    markers = 0;
  function add(item: Item, limit: number, allowExcerpt = false) {
    if (picked.has(item.index) || limit <= 0) return;
    let content = item.content;
    if (item.length > limit) {
      if (!allowExcerpt || limit < 2) return;
      const chars = Array.from(content);
      if (item.match >= 0 && limit >= 8) {
        const position = characters(content.slice(0, item.match));
        const start = Math.min(
          chars.length - limit + 2,
          Math.max(0, position - Math.floor(limit / 4)),
        );
        const end = start + limit - 2;
        content =
          (start ? "…" : "") +
          chars.slice(start, end).join("") +
          (end < chars.length ? "…" : "");
        markers += Number(start > 0) + Number(end < chars.length);
      } else {
        content = "…" + chars.slice(1 - limit).join("");
        markers++;
      }
      excerpts++;
    }
    picked.set(item.index, { role: item.role, content });
    selected += characters(content);
  }
  if (available <= budget) {
    for (const item of items) add(item, budget - selected);
  } else {
    // Retain the newest exchange and leave space for older matching content.
    for (const item of items.slice(0, 2))
      add(item, Math.floor(budget / 4), true);
    for (const item of items) {
      if (picked.has(item.index)) continue;
      const words = new Set<string>();
      for (const token of item.content.matchAll(/[\p{L}\p{N}_]{3,}/gu)) {
        const word = token[0].toLowerCase();
        if (!query.has(word)) continue;
        if (item.match < 0) item.match = token.index;
        words.add(word);
      }
      item.score = words.size;
    }
    const ranked = items
      .filter((x) => x.score)
      .sort((a, b) => b.score - a.score || b.index - a.index);
    for (const item of ranked) add(item, budget - selected, item === ranked[0]);
    for (const item of items) add(item, budget - selected);
  }
  const messages = [...picked.entries()]
    .sort(([a], [b]) => a - b)
    .map(([, row]) => row);
  return {
    messages,
    metrics: {
      selected: selected - markers,
      omitted: total - selected + markers,
      budget,
      excerpts,
    },
  };
}
