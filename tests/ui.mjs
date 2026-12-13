import { chromium } from "playwright-core";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";
mkdirSync(".local/screens", { recursive: true });
const b = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 940 } });
  p.setDefaultTimeout(4000);
  p.on("pageerror", (e) => {
    console.error(e);
    process.exitCode = 1;
  });
  await p.goto("http://127.0.0.1:4318");
  await p.locator("h1").waitFor();
  const rejected = await p.request.post("http://127.0.0.1:4318/api", {
    headers: { Origin: "https://example.org" },
    data: { a: "state" },
  });
  assert.equal(rejected.status(), 400);
  await p.getByText("Weitere Bereiche",{exact:true}).click(); const nav = p.locator("nav button").filter({hasNotText:"Weniger anzeigen"});
  for (let i = 0; i < 17; i++) {
    await nav.nth(i).click();
    await p.waitForTimeout(100);
    console.log(
      i,
      await p.locator("h1").innerText(),
      await p.evaluate(() => document.body.scrollWidth),
    );
    await p.screenshot({ path: ".local/screens/" + i + ".png" });
    if (i === 6) {
      await p.locator(".co-profile").first().click();
      await p.screenshot({ path: ".local/screens/profile.png" });
      await p.getByLabel("Schließen").click();
    }
  }
  await nav.nth(0).click();
  await p.setViewportSize({ width: 390, height: 844 });
  await p.getByLabel("Menü").click();
  await p.screenshot({ path: ".local/screens/mobile.png" });
  assert.equal(await p.evaluate(() => document.body.scrollWidth), 390);
  await p.keyboard.press("Control+k");
  await p
    .locator(".overlay button")
    .filter({ hasText: "Mission Control" })
    .click();
  await p.locator("textarea").fill("- [ ] Test überprüfen\nWer prüft?");
  await p.getByText("Prüfung starten").click();
  await p
    .locator("summary")
    .filter({ hasText: /Test überprüfen.*review/s })
    .first()
    .click();
  await p
    .locator("details[open] button")
    .filter({ hasText: "Freigeben" })
    .click();
  await p
    .locator("summary")
    .filter({ hasText: /Test überprüfen.*completed/s })
    .first()
    .waitFor();
  await p.reload();
  await p.getByText("Neuer Chat", { exact: true }).click();
  await p.getByLabel("Runtime").selectOption("Manuell");
  await p.getByLabel("Auftrag", { exact: true }).fill("UI Test");
  await p.getByLabel("Senden").click();
  await p.locator(".message").getByText("UI Test", { exact: true }).waitFor();
  await p.reload();
  await p.locator(".message").getByText("UI Test",{exact:true}).waitFor();
  await p.getByLabel("Menü").click();
  await nav.nth(2).click();
  await p.locator("main").getByText("UI Test",{exact:true}).filter({visible:true}).first().click();
  await p.locator(".message").getByText("UI Test", { exact: true }).waitFor();
} finally {
  await b.close();
}
