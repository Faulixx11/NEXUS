// Bibliographic metadata only. Never fetch URLs supplied by a search result.
export async function research(query: string) {
  if (
    typeof query !== "string" ||
    query.trim().length < 3 ||
    query.length > 220
  )
    throw Error("Suchbegriff muss 3–220 Zeichen haben");
  const url = new URL("https://api.crossref.org/works");
  url.searchParams.set("query.bibliographic", query.trim());
  url.searchParams.set("select", "DOI,title,published,publisher,author");
  url.searchParams.set("rows", "5");
  const r = await fetch(url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(12000),
    redirect: "error",
  });
  if (!r.ok || !r.body)
    throw Error("Crossref nicht verfügbar · HTTP " + r.status);
  const reader = r.body.getReader(),
    chunks = [];
  let size = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    if ((size += value.length) > 1500000) {
      await reader.cancel();
      throw Error("Antwort zu groß");
    }
    chunks.push(value);
  }
  const items = JSON.parse(Buffer.concat(chunks).toString()).message?.items;
  if (!Array.isArray(items)) throw Error("Ungültige Crossref-Antwort");
  const clean = (s: any) =>
    String(s || "")
      .replace(/<[^>]*>/g, "")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 350);
  const results = items
    .slice(0, 5)
    .filter((i) => i?.title?.[0] && /^10\.\d{4,9}\/\S+$/.test(i.DOI))
    .map((i, n) => {
      const date = i.published?.["date-parts"]?.[0]?.join("-") || "o. D.";
      const author = clean(i.author?.[0]?.family || i.publisher);
      return (
        "[" +
        (n + 1) +
        "] " +
        author +
        " (" +
        clean(date) +
        "). " +
        clean(i.title[0]) +
        "\nhttps://doi.org/" +
        i.DOI.split("/").map(encodeURIComponent).join("/")
      );
    });
  if (!results.length) throw Error("Keine zitierfähigen Treffer");
  return (
    "Crossref · " +
    new Date().toISOString().slice(0, 10) +
    " · " +
    clean(query) +
    "\nNur bibliografische Metadaten, Volltexte und Qualität ungeprüft.\n" +
    results.join("\n")
  );
}
