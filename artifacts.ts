export type Entry = {
  id: string;
  name: string;
  created: number;
  hash: string;
  type: string;
  size: number;
  project: string;
  chat: string;
  origin: string;
  version: number;
};
let scope = { chat: "", project: "", origin: "Browser" };
export function bindArtifacts(chat: string, project: string, origin: string) {
  scope = { chat, project, origin };
}
let connection: Promise<IDBDatabase> | undefined;
function db() {
  return (connection ??= new Promise<IDBDatabase>((ok, fail) => {
    const r = indexedDB.open("nexus-artifacts-v1", 1);
    r.onupgradeneeded = () => {
      r.result.createObjectStore("meta", { keyPath: "id" });
      r.result.createObjectStore("bytes");
      r.result.createObjectStore("versions");
    };
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  }));
}
async function digest(blob: Blob) {
  return Array.from(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", await blob.arrayBuffer()),
    ),
    (b) => b.toString(16).padStart(2, "0"),
  ).join("");
}
export let warning = "";
export async function record(blob: Blob, name: string) {
  const context = { ...scope };
  try {
    if (!blob.size || blob.size > 100 * 1024 * 1024) throw Error();
    const id = crypto.randomUUID(),
      hash = await digest(blob),
      database = await db();
    const key = JSON.stringify([context.project, context.chat, name]);
    await new Promise<void>((ok, fail) => {
      const tx = database.transaction(
        ["meta", "bytes", "versions"],
        "readwrite",
      );
      const v = tx.objectStore("versions"),
        r = v.get(key);
      r.onsuccess = () => {
        const version = (r.result ?? 0) + 1;
        v.put(version, key);
        tx.objectStore("meta").put({
          ...context,
          id,
          hash,
          version,
          name,
          created: Date.now(),
          type: blob.type,
          size: blob.size,
        });
        tx.objectStore("bytes").put(blob, id);
      };
      tx.oncomplete = () => ok();
      tx.onabort = () => fail(tx.error);
    });
    warning = "";
  } catch {
    warning =
      "Export konnte nicht zusätzlich archiviert werden. Speicher prüfen. Maximal 100 MiB pro Datei.";
  }
  window.dispatchEvent(new Event("artifact"));
}
export async function entries() {
  const d = await db();
  return new Promise<Entry[]>((ok, fail) => {
    const r = d.transaction("meta").objectStore("meta").getAll();
    r.onsuccess = () => ok(r.result.sort((a, b) => b.created - a.created));
    r.onerror = () => fail(r.error);
  });
}
export async function retrieve(e: Entry) {
  const d = await db();
  const blob = await new Promise<Blob>((ok, fail) => {
    const r = d.transaction("bytes").objectStore("bytes").get(e.id);
    r.onsuccess = () => ok(r.result);
    r.onerror = () => fail(r.error);
  });
  if (!blob || (await digest(blob)) !== e.hash)
    throw Error("Prüfsumme stimmt nicht überein oder Datei fehlt");
  return blob;
}
export async function remove(id: string) {
  const d = await db();
  await new Promise<void>((ok, fail) => {
    const tx = d.transaction(["meta", "bytes"], "readwrite");
    for (const table of ["meta", "bytes"]) tx.objectStore(table).delete(id);
    tx.oncomplete = () => ok();
    tx.onabort = () => fail(tx.error);
  });
  window.dispatchEvent(new Event("artifact"));
}
