import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { archive } from "../core.ts";
test("WAL-Migration, Instanzschutz, Sicherung und Wiederherstellung", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "NEXUS (Archiv) "));
  process.env.NEXUS_DATA_DIR = join(dir, "Ziel");
  process.env.NEXUS_IMPORT = join(dir, "alt.sqlite");
  const { openStorage, snapshot, legacyCandidates } =
    await import("../storage.ts");
  const source = new DatabaseSync(process.env.NEXUS_IMPORT);
  t.after(() => {
    source.close();
    rmSync(dir, { recursive: true, force: true });
  });
  archive(source).set("kontrolle", "erhalten");
  assert.equal(
    legacyCandidates([process.env.NEXUS_IMPORT, process.env.NEXUS_IMPORT])
      .length,
    1,
  );
  let s = await openStorage(false);
  const data = archive(s.db);
  assert.equal(data.get("kontrolle"), "erhalten");
  await assert.rejects(openStorage(false), /bereits/);
  const file = await snapshot(s.db, s.backupDir);
  data.set("kontrolle", "neu");
  s.db.close();
  s.release();
  const bad = new DatabaseSync(join(dir, "future.sqlite"));
  bad.exec("PRAGMA user_version=999");
  bad.close();
  await assert.rejects(
    openStorage(false, join(dir, "future.sqlite")),
    /inkompatibel/,
  );
  s = await openStorage(false);
  assert.equal(archive(s.db).get("kontrolle"), "neu");
  s.db.close();
  s.release();
  s = await openStorage(false, file);
  assert.equal(archive(s.db).get("kontrolle"), "erhalten");
  assert.equal(archive(source).get("kontrolle"), "erhalten");
  s.db.close();
  s.release();
  assert.equal(
    JSON.parse(
      readFileSync(join(process.env.NEXUS_DATA_DIR, "update.json"), "utf8"),
    ).mode,
    "restore",
  );
});
