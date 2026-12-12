import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { crc32, deflateRawSync } from "node:zlib";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { install, activate, unpack } from "../updater.ts";

function zip(version: string, extra = "safe.ts") {
  const files = [
    ["package.json", JSON.stringify({ name: "nexus", version })],
    ["server.ts", ""],
    ["START-NEXUS.cmd", "exit /b 1"],
    ["dist/index.html", "hello"],
    [extra, "content"],
  ];
  const local: Buffer[] = [],
    central: Buffer[] = [];
  let offset = 0;
  for (const [path, value] of files) {
    const name = Buffer.from("NEXUS/" + path),
      data = Buffer.from(value),
      compressed = deflateRawSync(data);
    const header = Buffer.alloc(30),
      directory = Buffer.alloc(46);
    header.writeUInt32LE(0x04034b50);
    header.writeUInt16LE(20, 4);
    header.writeUInt16LE(8, 8);
    header.writeUInt32LE(crc32(data), 14);
    header.writeUInt32LE(compressed.length, 18);
    header.writeUInt32LE(data.length, 22);
    header.writeUInt16LE(name.length, 26);
    directory.writeUInt32LE(0x02014b50);
    header.copy(directory, 6, 4);
    directory.writeUInt32LE(offset, 42);
    central.push(directory, name);
    local.push(header, name, compressed);
    offset += header.length + name.length + compressed.length;
  }
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(Buffer.concat(central).length, 12);
  end.writeUInt32LE(offset, 16);
  const bytes = Buffer.concat([...local, ...central, end]);
  return [bytes, createHash("sha256").update(bytes).digest("hex")] as const;
}
test("Pinned ZIP, side-by-side installation and rollback", (t) => {
  const dir = mkdtempSync(join(tmpdir(), "NEXUS (lokal) "));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const v1 = install(dir, ...zip("1.0.0"));
  const v2 = install(dir, ...zip("2.0.0"));
  const launcher = () => readFileSync(join(dir, "START-NEXUS.cmd"), "utf8");
  assert.ok(launcher().includes(v2));
  assert.throws(() => install(dir, ...zip("1.0.0")));
  assert.ok(launcher().includes(v2));
  activate(dir, v1);
  assert.ok(launcher().includes(v1));
  assert.equal(readFileSync(join(dir, v2, "dist/index.html"), "utf8"), "hello");
});
test("Reject unpinned, unsafe or private archive entries", () => {
  assert.throws(() => unpack(zip("1.0.0")[0], "0".repeat(64)), /SHA-256/);
  for (const extra of [
    "../test",
    "C:/test",
    "aux.txt",
    "a\\b",
    ".local/chat.sqlite",
    ".env",
    "START-NEXUS.CMD",
  ])
    assert.throws(() => unpack(...zip("1.0.0", extra)));
});
