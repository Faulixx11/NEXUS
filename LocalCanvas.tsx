import React, { useState } from "react";
import { record } from "./artifacts.ts";
export default function LocalCanvas({
  api,
}: {
  api: (a: string, p: any) => Promise<string>;
}) {
  const [text, T] = useState(""),
    [url, U] = useState(""),
    [status, S] = useState(""),
    [busy, B] = useState(false);
  async function render() {
    if (
      !confirm(
        "Einen Auftrag an dein lokales AUTOMATIC1111 auf 127.0.0.1:7860 senden? Nur bei vertrauenswürdigem Dienst und Modell bestätigen.",
      )
    )
      return;
    B(true);
    U("");
    S("Lokaler Bildauftrag läuft …");
    try {
      const b64 = await api("localImage", { text, approve: true });
      const img = new Image();
      img.src = "data:image/png;base64," + b64;
      await img.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 512;
      canvas.getContext("2d")!.drawImage(img, 0, 0);
      const png = await new Promise<Blob>((ok, no) =>
        canvas.toBlob((b) => (b ? ok(b) : no(Error("PNG fehlt")))),
      );
      U(canvas.toDataURL());
      await record(png, "NEXUS-Lokal.png");
      S("512 × 512 · Lokales Modell");
    } catch (e) {
      S((e as Error).message);
    } finally {
      B(false);
    }
  }
  return (
    <details>
      <summary>Bild mit lokalem Modell erzeugen</summary>
      <p>
        Benötigt eigenes AUTOMATIC1111 mit aktivierter API und geladenem Modell.
        Keine Installation durch NEXUS. Ein Bild mit 18 Schritten.
      </p>
      <input
        placeholder="Bildbeschreibung"
        maxLength={700}
        value={text}
        onChange={(e) => T(e.target.value)}
      />
      <button disabled={busy || !text.trim()} onClick={render}>
        Ein Bild erzeugen
      </button>
      <p role="status">{status}</p>
      {url && (
        <a href={url} download="NEXUS-Lokal.png">
          <img alt="Lokales Ergebnis" style={{ maxWidth: "100%" }} src={url} />{" "}
          PNG herunterladen
        </a>
      )}
    </details>
  );
}
