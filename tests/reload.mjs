import { chromium } from "playwright-core";
import { spawn, execFileSync } from "node:child_process";
import {
  mkdtempSync,
  copyFileSync,
  readFileSync,
  writeFileSync,
  cpSync,
  readdirSync,
  rmSync,
} from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { once } from "node:events";
import assert from "node:assert/strict";
const root = mkdtempSync(join(tmpdir(), "NEXUS Test (2) "));
const repo = mkdtempSync(join(tmpdir(), "NEXUS-Example-"));
const file = join(repo, "sum.js");
writeFileSync(file, "export const sum=(a,b)=>a-b");
const git = (...args) =>
  execFileSync("git", args, { cwd: repo, stdio: "ignore" });
git("init", "-b", "main");
git("add", "sum.js");
git(
  "-c",
  "user.name=Tests",
  "-c",
  "user.email=test@example.invalid",
  "commit",
  "-m",
  "fixture",
);
const port = 14317;
const url = "http://127.0.0.1:" + port;
for (const f of readdirSync(".").filter(
  (f) => f.endsWith(".ts") || f === "package.json",
))
  copyFileSync(f, join(root, f));
cpSync("dist", join(root, "dist"), { recursive: true });
writeFileSync(
  join(root, "codex.ts"),
  'export function clearCodexThread(){};export async function codex(a,p,d){d("export const sum=(a,b)=>a+b");return {}}',
);
const server = join(root, "server.ts");
writeFileSync(
  server,
  readFileSync(server, "utf8").replace("4317", String(port)),
);
writeFileSync(
  join(root, "gpt.ts"),
  `
export async function gpt(a,p,d){
 if(a==="status")return {connected:true}
 if(a==="models")return [{name:"Test",id:"fixture",efforts:["low","high"]}]
 if(a!=="run")throw Error("unexpected")
 d("Zwischenstand")
 await new Promise(resolve=>setTimeout(resolve,1300))
 d(" fertig")
 return {usage:{total_tokens:10}}
}`,
);
let child;
async function start() {
  child = spawn(process.execPath, ["server.ts"], {
    cwd: root,
    env: { ...process.env, NEXUS_DATA_DIR: join(root, "data") },
    stdio: ["ignore", "pipe", "inherit"],
  });
  const [output] = await Promise.race([
    once(child.stdout, "data"),
    once(child, "exit"),
  ]);
  assert.match(String(output), /14317/);
}
async function stop() {
  if (child && child.exitCode === null) {
    child.kill();
    await once(child, "exit");
  }
}
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  await start();
  const page = await browser.newPage();
  page.setDefaultTimeout(7500);
  await page.goto(url);
  await page
    .locator('option[value="fixture"]')
    .first()
    .waitFor({ state: "attached" });
  await page.getByLabel("Runtime").selectOption("GPT");
  await page.getByLabel("Auftrag", { exact: true }).fill("Frage zum Test");
  await page.getByLabel("Senden").click();
  await page.getByText("Zwischenstand", { exact: true }).waitFor();
  await page.reload();
  await page.locator(".message").getByText("Zwischenstand fertig").waitFor();
  await stop();
  await start();
  await page.reload();
  await page.locator(".message").getByText("Zwischenstand fertig").waitFor();
  assert.equal(await page.getByLabel("Runtime").inputValue(), "GPT");
  await page.getByLabel("Runtime").selectOption("CEO-Team");
  page.on("dialog", (d) => d.accept("Addition korrigieren"));
  await page.getByLabel("Auftrag", { exact: true }).fill("Software testen");
  await page.getByLabel("Senden").click();
  await page.getByText("Läuft · Auftrag ansehen").click();
  await page.getByText(/3 \/ 3 Schritte/).waitFor();
  await page.screenshot({ path: ".local/screens/team-test.png" });
  const data = await page.evaluate(
    async () =>
      await (
        await fetch("/api", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ a: "state" }),
        })
      ).json(),
  );
  assert.equal(data.runs.length, 2);
  assert.equal(data.chats.length, 3);
  assert.equal(data.runs[0].steps.length, 3);
  await page.locator("nav").getByText("Second Brain").click();
  await page.getByLabel("Gesprächsjournal durchsuchen").fill("Zwischenstand");
  await page
    .locator("main p")
    .filter({ hasText: "›Zwischenstand‹ fertig" })
    .first()
    .waitFor();
  await page.locator("nav").getByText("Executive Chat").click();
  await page.getByLabel("Runtime").selectOption("Einfach");
  await page.getByLabel("Denkstufe").selectOption("low");
  await page.getByLabel("Runtime").selectOption("Auto");
  await page.getByLabel("Auftrag", { exact: true }).fill("42 × 11");
  await page.getByLabel("Senden").click();
  await page.locator(".message").getByText("462", { exact: true }).waitFor();
  await page.getByLabel("Runtime").selectOption("CEO Plus");
  await page
    .getByLabel("Auftrag", { exact: true })
    .fill("@Software Architect: Plan\n@Test Engineer: Tests");
  await page.getByText(/Arbeitsplan · 4 Anfragen/).waitFor();
  await page.getByLabel("Runtime").selectOption("ChatGPT-Team");
  await page.getByLabel("Senden").click();
  await page.locator("main details").getByRole("button", { name: /Software Architect ·/ }).click();
  await page.getByLabel("Manuelles Ergebnis").fill("Testentwurf");
  await page.getByRole("button", { name: "Ergebnis übernehmen" }).click();
  await page.getByText(/1 \/ 4 importiert/).waitFor();
  await page.reload();
  await page.locator("main details").getByRole("button", { name: /Test Engineer ·/ }).click();
  assert.match(
    await page.getByLabel("Auftrag zur Übergabe").inputValue(),
    /Testentwurf/,
  );
  await page.getByText("Weitere Bereiche",{exact:true}).click();
  await page.locator("nav").getByText("Coding Workspace").click();
  await page.getByLabel("Projektpfad").fill(repo);
  await page.getByRole("button", { name: "Öffnen", exact: true }).click();
  await page.getByText("sum.js", { exact: true }).first().click();
  await page.getByText("Codex-Vorschlag").click();
  await page.getByText(/Vorschlag im Editor/).waitFor();
  await page.getByText("Diff prüfen", { exact: true }).click();
  const approve = page.getByText("Änderung freigeben");
  await approve.waitFor();
  assert.match(readFileSync(file, "utf8"), /a-b/);
  await page.screenshot({
    path: ".local/screens/diff-test.png",
    fullPage: true,
  });
  await approve.click();
  await page.getByText("Zurücknehmen").waitFor();
  assert.match(readFileSync(file, "utf8"), /a\+b/);
  await page.getByText("Zurücknehmen").click();
  await page.getByText("Zurücknehmen").waitFor({ state: "detached" });
  assert.match(readFileSync(file, "utf8"), /a-b/);
  console.log("OK · Datei, simulierter Codex, Diff, Freigabe und Rücknahme");
  console.log(
    "OK · Reload während Stream, Neustart, CEO mit 2 Teilchats, 1 Teammission",
  );
} finally {
  await stop();
  await browser.close();
  rmSync(repo, { recursive: true, force: true });
  rmSync(root, { recursive: true, force: true });
}
