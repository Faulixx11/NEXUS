import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { readFileSync, mkdirSync } from "node:fs";
import { unzipSync, strFromU8 } from "fflate";
mkdirSync(".local/screens", { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } });
  p.setDefaultTimeout(7500);
  await p.goto(process.env.WEB_URL || "http://127.0.0.1:4333/app/");
  await p.getByLabel("Neuer Auftrag").fill("Software Design")
  await p.getByText("Auftrag planen →").click()
  await p.getByLabel(/^Ergebnis /).first().fill("Testentwurf")
  await p.reload()
  await p.getByText("Bericht als Dokument öffnen").click()
  assert.match(await p.getByLabel("Dokumentinhalt").inputValue(),/Testentwurf/)
  await p.getByRole("button",{name:"Studio",exact:true}).click()
  await p.getByText("Motion Studio", { exact: true }).waitFor();
  assert.ok(
    (await p.evaluate(() => document.documentElement.scrollWidth)) <= 390,
  );
  await p.getByRole("button", { name: "Dokumente & Daten" }).click();
  await p.getByLabel("Dokumentinhalt").fill("1;2;3");
  await p.getByText(/Mittelwert 2/).waitFor();
  await p.getByLabel("Dokumentinhalt").fill("NEXUS & ATLAS");
  const wait = p.waitForEvent("download");
  await p.getByText("DOCX exportieren").click();
  const path = ".local/screens/test.docx";
  await (await wait).saveAs(path);
  assert.match(
    strFromU8(unzipSync(readFileSync(path))["word/document.xml"]),
    /NEXUS &amp; ATLAS/,
  );
  await p.getByText(/Artefakte · 1/).click()
  await p.reload()
  await p.getByText(/Artefakte · 1/).click()
  p.once("dialog",d=>d.accept())
  const pack=p.waitForEvent("download")
  await p.getByText("ZIP sichern (1)").click()
  const files=unzipSync(readFileSync(await (await pack).path()))
  const [entry]=JSON.parse(strFromU8(files["manifest.json"]))
  assert.deepEqual(Buffer.from(files[entry.path]),readFileSync(path))
  const archive=p.waitForEvent("download")
  await p.getByText("Prüfen & laden").click()
  assert.deepEqual(readFileSync(await (await archive).path()),readFileSync(path))
  await p.getByText("Teamplan", { exact: true }).click();
  await p.getByLabel("Auftrag",{exact:true}).fill("Software Design");
  await p.getByRole("heading",{name:"Software Architect",exact:true}).waitFor();
  console.log("Web: Studio, 390px, Daten, DOCX und Teamplan OK");
} finally {
  await browser.close();
}
