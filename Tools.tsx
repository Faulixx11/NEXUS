import { record } from "./artifacts.ts";
import { useState } from "react";
import { zipSync, strToU8 } from "fflate";
function doc(text: string) {
  const xml = text
    .split("\n")
    .map(
      (line) =>
        '<w:p><w:r><w:t xml:space="preserve">' +
        line
          .replace(/[\u0000-\u0008\u000b-\u001f]/g, "")
          .replace(/&/g, "&amp;")
          .replace(/</g, "&lt;")
          .replace(/>/g, "&gt;") +
        "</w:t></w:r></w:p>",
    )
    .join("");
  return zipSync({
    "[Content_Types].xml": strToU8(
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    ),
    "_rels/.rels": strToU8(
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    ),
    "word/document.xml": strToU8(
      '<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>' +
        xml +
        "</w:body></w:document>",
    ),
  });
}
export default function Tools({ initial = "" }: { initial?: string }) {
  const [text, set] = useState(initial),
    [receipt, show] = useState("");
  const values = text
    .trim()
    .split(/[;\s]+/)
    .map((x) => x.replace(",", "."));
  const valid =
    text.trim() &&
    values.every(
      (x) => /^[+-]?\d+(\.\d+)?$/.test(x) && Number.isFinite(Number(x)),
    );
  const nums = valid ? values.map(Number).sort((a, b) => a - b) : [];
  const n = nums.length;
  async function save(ext: string) {
    const b =
      ext === "docx"
        ? doc(text)
        : strToU8(ext === "json" ? JSON.stringify({ text }, null, 2) : text);
    const bytes = new Uint8Array(b);
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([bytes]));
    a.download = "NEXUS." + ext;
    void record(new Blob([bytes]), a.download);
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    show(
      a.download +
        " · " +
        bytes.length +
        " Bytes · SHA-256 " +
        Array.from(new Uint8Array(hash), (v) =>
          v.toString(16).padStart(2, "0"),
        ).join(""),
    );
  }
  return (
    <section className="panel">
      <h2>Dokumente & Daten</h2>
      <p>
        Text oder eine Zahlenspalte eingeben. Trennzeichen sind Leerzeichen,
        Zeilenumbruch oder Semikolon. Verarbeitung im Browser.
      </p>
      <textarea
        style={{ width: "100%", minHeight: 180 }}
        aria-label="Dokumentinhalt"
        value={text}
        maxLength={150000}
        onChange={(e) => {
          set(e.target.value);
          show("");
        }}
      />
      {n > 0 && (
        <p>
          {n} Werte · Mittelwert{" "}
          {nums.reduce((a, b) => a + b / n, 0).toLocaleString("de")} · Median{" "}
          {(
            nums[Math.floor((n - 1) / 2)] / 2 +
            nums[Math.floor(n / 2)] / 2
          ).toLocaleString("de")}{" "}
          · Min {nums[0]} · Max {nums[n - 1]}
        </p>
      )}
      <div className="row">
        {["docx", "md", "json"].map((ext) => (
          <button key={ext} disabled={!text.trim()} onClick={() => save(ext)}>
            {ext.toUpperCase()} exportieren
          </button>
        ))}
      </div>
      <small style={{ overflowWrap: "anywhere" }}>{receipt}</small>
    </section>
  );
}
