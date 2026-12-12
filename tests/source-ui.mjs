import { chromium } from "playwright-core";
import { zipSync, strToU8 } from "fflate";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const p = await browser.newPage({ viewport: { width: 720, height: 140 } });
  await p.setContent("<h1 style='font: bold 60px Arial'>NEXUS TEST</h1>");
  const pdf = await p.pdf(),
    png = await p.screenshot();
  const docx = Buffer.from(
    zipSync({
      "word/document.xml": strToU8(
        '<w:document xmlns:w="urn:word"><w:p><w:t>NEXUS TEST</w:t></w:p></w:document>',
      ),
    }),
  );
  p.on("pageerror", console.error);
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await p.goto("http://127.0.0.1:4318");
  await p
    .locator("summary")
    .filter({ hasText: /^Quellen$/ })
    .first()
    .click({ timeout: 3000 });
  for (const [ext, buffer] of Object.entries({ docx, pdf, png })) {
    await p
      .getByLabel("Dokument oder Bild")
      .setInputFiles({
        name: "Test." + ext,
        mimeType: "application/octet-stream",
        buffer,
      });
    await p
      .locator('textarea[aria-label="Quellenvorschau"],[role=alert]')
      .first()
      .waitFor({ timeout: 12000 });
    if (await p.getByRole("alert").count())
      throw Error(await p.getByRole("alert").first().innerText());
    const content = await p.getByLabel("Quellenvorschau").inputValue();
    console.log(ext, content);
    assert.match(content, /NEXUS/);
    await p.getByText("Verwerfen", { exact: true }).click();
  }
} finally {
  await browser.close();
}
