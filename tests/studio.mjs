import { chromium } from "playwright-core";
import { mkdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import assert from "node:assert/strict";

const root = ".local/screens/";
mkdirSync(root, { recursive: true });
const browser = await chromium.launch({
  executablePath: process.env.CHROME || "/usr/bin/chromium",
});
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 940 },
  });
  page.on("pageerror", (e) => {
    console.error(e);
    process.exitCode = 1;
  });
  page.setDefaultTimeout(20000);
  await page.goto("http://127.0.0.1:4318");
  await page
    .locator("nav button")
    .filter({ hasText: /^(Motion )?Studio$/ })
    .click();
  const input = page.getByLabel("Titel", { exact: true });
  await input.fill("Test <A> & B");
  async function save(name) {
    const promise = page.waitForEvent("download");
    await page
      .getByRole("button", { name, exact: typeof name === "string" })
      .click();
    const file = await promise;
    const path = root + file.suggestedFilename();
    await file.saveAs(path);
    return path;
  }
  assert.match(
    readFileSync(await save("SVG"), "utf8"),
    /Test &lt;A&gt; &amp; B/,
  );
  await input.fill("NEXUS");
  assert.equal(readFileSync(await save("PNG")).toString("ascii", 1, 4), "PNG");
  await page.getByRole("button", { name: /^3s ·/ }).click();
  await page.getByLabel(/Start ·/).press("ArrowRight");
  await page.getByRole("button", { name: /^4s ·/ }).waitFor();
  await page.getByRole("button", { name: /^0s ·/ }).click();
  await page.screenshot({ path: root + "studio.png", fullPage: true });
  const original = await save(/^Video · /);
  const duration = (path) =>
    Number(
      execFileSync(
        "ffprobe",
        [
          "-v",
          "error",
          "-show_entries",
          "format=duration",
          "-of",
          "csv=p=0",
          path,
        ],
        { stdio: ["ignore", "pipe", "inherit"], encoding: "utf8" },
      ),
    );
  console.log("Original", original, duration(original));
  const target = root + "test.mp4";
  // Normalise real-time capture timestamps and ensure a broadly playable H.264 file.
  execFileSync(
    "ffmpeg",
    [
      "-loglevel",
      "error",
      "-y",
      "-i",
      original,
      "-an",
      "-vf",
      "fps=25,tpad=stop_mode=clone:stop_duration=0.5",
      "-t",
      "10",
      "-c:v",
      "libx264",
      "-threads",
      "3",
      "-preset",
      "ultrafast",
      "-pix_fmt",
      "yuv420p",
      "-movflags",
      "+faststart",
      target,
    ],
    { stdio: "inherit" },
  );
  assert.equal(duration(target), 10);
  console.log("OK · SVG, PNG, edited timeline, 10s MP4");
} finally {
  await browser.close();
}
