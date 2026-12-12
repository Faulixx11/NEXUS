import { createHash, randomUUID } from "node:crypto";
import {
  existsSync,
  readFileSync,
  writeFileSync,
  mkdirSync,
  renameSync,
  readdirSync,
  statSync,
  rmSync,
} from "node:fs";
import { resolve, join, dirname, basename } from "node:path";
import { homedir } from "node:os";
import { createInterface } from "node:readline/promises";
import { crc32, inflateRawSync } from "node:zlib";

const limit = 64 * 1024 * 1024;
const root = join(
  process.env.LOCALAPPDATA || join(homedir(), ".local", "share"),
  "NEXUS-Updates",
);
const versionId = /^v\d+\.\d+\.\d+-[a-f0-9]{16}$/;
const required = [
  "package.json",
  "START-NEXUS.cmd",
  "server.ts",
  "dist/index.html",
];
function check(
  value: unknown,
  reason = "Ungültiges ZIP-Format",
): asserts value {
  if (!value) throw Error(reason);
}
// Restricted release format. Recreate regular files only, never archive permissions or links.
export function unpack(zip: Buffer, pin: string) {
  check(
    zip.length <= limit &&
      /^[0-9a-f]{64}$/i.test(pin) &&
      createHash("sha256").update(zip).digest("hex") === pin.toLowerCase(),
    "SHA-256 stimmt nicht überein",
  );
  let end = zip.length - 22;
  while (
    end >= 0 &&
    end >= zip.length - 65557 &&
    zip.readUInt32LE(end) !== 0x06054b50
  )
    end--;
  check(
    end >= 0 &&
      zip.readUInt32LE(end) === 0x06054b50 &&
      end + 22 + zip.readUInt16LE(end + 20) === zip.length,
  );
  const count = zip.readUInt16LE(end + 10);
  let pos = zip.readUInt32LE(end + 16),
    size = 0;
  check(count > 0 && count <= 3000 && pos + zip.readUInt32LE(end + 12) === end);
  const files = new Map<string, Buffer>(),
    seen = new Set<string>();
  const decoder = new TextDecoder("utf-8", { fatal: true });
  for (let i = 0; i < count; i++) {
    check(zip.readUInt32LE(pos) === 0x02014b50);
    const flags = zip.readUInt16LE(pos + 8),
      method = zip.readUInt16LE(pos + 10),
      crc = zip.readUInt32LE(pos + 16);
    const compressed = zip.readUInt32LE(pos + 20),
      length = zip.readUInt32LE(pos + 24),
      n = zip.readUInt16LE(pos + 28);
    const local = zip.readUInt32LE(pos + 42),
      kind = zip.readUInt32LE(pos + 38) >>> 28;
    const name = decoder.decode(zip.subarray(pos + 46, pos + 46 + n));
    pos += 46 + n + zip.readUInt16LE(pos + 30) + zip.readUInt16LE(pos + 32);
    check(
      !(flags & 1) &&
        [0, 8].includes(method) &&
        [0, 4, 8].includes(kind) &&
        pos <= end,
    );
    const parts = name.replace(/\/$/, "").split("/");
    check(
      name.length < 220 &&
        parts.every(
          (p) =>
            /^[\w.() @+-]+$/.test(p) &&
            !/[. ]$/.test(p) &&
            !/^(?:con|nul|prn|aux|com\d|lpt\d)(?:\.|$)/i.test(p) &&
            !/^(?:\.local|\.git|\.nexus-auth|\.env.*|node_modules|.*\.(sqlite.*|db|pem|key))$/i.test(
              p,
            ),
        ),
      "Unzulässiger Archivpfad",
    );
    check(!seen.has(name.toLowerCase()), "Doppelter Pfad");
    seen.add(name.toLowerCase());
    if (name.endsWith("/")) continue;
    size += length;
    check(size <= 2 * limit && zip.readUInt32LE(local) === 0x04034b50);
    const start =
      local + 30 + zip.readUInt16LE(local + 26) + zip.readUInt16LE(local + 28);
    check(start + compressed <= end);
    const data = zip.subarray(start, start + compressed);
    const bytes =
      method === 8
        ? inflateRawSync(data, { maxOutputLength: length + 1 })
        : data;
    check(bytes.length === length && crc32(bytes) === crc);
    files.set(name, bytes);
  }
  check(pos === end);
  const first = files.keys().next().value;
  check(first);
  const prefix = files.has("package.json") ? "" : first.split("/")[0] + "/";
  const entries = new Map<string, Buffer>();
  for (const [name, data] of files) {
    check(name.startsWith(prefix));
    entries.set(name.slice(prefix.length), data);
  }
  check(
    required.every((n) => entries.has(n)),
    "NEXUS-Programmdateien fehlen",
  );
  const pkg = JSON.parse(entries.get("package.json")!.toString());
  const id = "v" + pkg.version + "-" + pin.slice(0, 16).toLowerCase();
  check(pkg.name === "nexus" && versionId.test(id), "Ungültige NEXUS-Version");
  return { id, entries };
}
function atomic(file: string, data: string) {
  const temp = file + "." + randomUUID();
  writeFileSync(temp, data, { flag: "wx", mode: 0o600 });
  renameSync(temp, file);
}
export function activate(base: string, id: string) {
  check(
    versionId.test(id) && required.every((n) => existsSync(join(base, id, n))),
    "Version fehlt",
  );
  // Only the locally validated version identifier enters the command file.
  atomic(
    join(base, "START-NEXUS.cmd"),
    [
      "@echo off",
      "setlocal DisableDelayedExpansion",
      'cd /d "%~dp0' + id + '" || exit /b 1',
      '".\\START-NEXUS.cmd"',
      "",
    ].join("\r\n"),
  );
}
export function install(base: string, zip: Buffer, pin: string) {
  const { id, entries } = unpack(zip, pin);
  const stage = join(base, ".stage-" + randomUUID());
  mkdirSync(stage, { recursive: true, mode: 0o700 });
  try {
    check(
      !existsSync(join(base, id)),
      "Version bereits installiert. Unter Rückkehr auswählen.",
    );
    for (const [name, bytes] of entries) {
      const target = join(stage, name);
      mkdirSync(dirname(target), { recursive: true, mode: 0o700 });
      writeFileSync(target, bytes, { flag: "wx", mode: 0o600 });
    }
    renameSync(stage, join(base, id));
    activate(base, id);
    return id;
  } finally {
    rmSync(stage, { recursive: true, force: true });
  }
}
async function main() {
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    const ask = async (msg: string) => (await rl.question(msg)).trim();
    const previous = existsSync(root)
      ? readdirSync(root).filter((v) => versionId.test(v))
      : [];
    const path =
      process.argv[2] ||
      (await ask("Lokales Drive-ZIP hierher ziehen oder R für Rückkehr: "));
    if (path.toUpperCase() === "R") {
      check(
        previous.length,
        "Erste Version über den ursprünglichen Programmordner starten.",
      );
      previous.forEach((v, i) => console.log(i + 1, v));
      const id =
        previous[Number(await ask("Nummer der gewünschten Version: ")) - 1];
      activate(root, id);
    } else {
      const file = resolve(path.replace(/^"(.*)"$/, "$1"));
      check(
        path && /\.zip$/i.test(file) && statSync(file).size <= limit,
        "Lokales ZIP bis 64 MiB erforderlich",
      );
      console.log("Paket:", basename(file));
      const pin = await ask(
        "SHA-256 aus unabhängiger Freigabe zur Installation eingeben: ",
      );
      console.log("Installiert:", install(root, readFileSync(file), pin));
    }
    console.log(
      "Start nach Beenden der bisherigen Instanz:",
      join(root, "START-NEXUS.cmd"),
    );
  } finally {
    rl.close();
  }
}
if (process.argv[1] && resolve(process.argv[1]) === import.meta.filename)
  await main().catch((e) => {
    console.error(
      "Update abgebrochen.",
      e instanceof SyntaxError ? "Paket ungültig." : e.message,
    );
    process.exitCode = 1;
  });
