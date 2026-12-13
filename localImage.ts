import { request } from "node:http";
let busy = false;
export function imageRequest(input: any) {
  if (
    input?.approve !== true ||
    typeof input.text !== "string" ||
    !input.text.trim() ||
    input.text.length > 700 ||
    /[<>\x00-\x1f]/.test(input.text)
  )
    throw Error("Kurzen Bildtext ohne Steuerzeichen bestätigen");
  return JSON.stringify({
    prompt: input.text.trim(),
    width: 512,
    height: 512,
    steps: 18,
    batch_size: 1,
    n_iter: 1,
    save_images: false,
    send_images: true,
  });
}
export function imageResult(body: string) {
  const image = JSON.parse(body).images?.[0];
  if (typeof image !== "string" || !/^[a-zA-Z0-9+/]+=*$/.test(image))
    throw Error("Bild fehlt");
  const b = Buffer.from(image, "base64");
  if (
    b.length < 64 ||
    b.subarray(0, 16).toString("hex") !== "89504e470d0a1a0a0000000d49484452" ||
    b.readUInt32BE(16) !== 512 ||
    b.readUInt32BE(20) !== 512
  )
    throw Error("PNG mit 512 × 512 erwartet");
  return image;
}
export async function localImage(input: any) {
  const body = imageRequest(input);
  if (busy) throw Error("Bildauftrag läuft bereits");
  busy = true;
  try {
    return await new Promise<string>((resolve, reject) => {
      const req = request(
        {
          hostname: "127.0.0.1",
          port: 7860,
          path: "/sdapi/v1/txt2img",
          method: "POST",
          agent: false,
          signal: AbortSignal.timeout(120000),
          headers: { "content-type": "application/json" },
        },
        (res) => {
          const chunks: Buffer[] = [];
          let size = 0;
          res.on("error", reject);
          if (res.statusCode !== 200) {
            res.destroy();
            reject(Error());
            return;
          }
          res.on("data", (b: Buffer) => {
            if ((size += b.length) > 5000000) res.destroy(Error());
            else chunks.push(b);
          });
          res.on("end", () => {
            try {
              resolve(imageResult(Buffer.concat(chunks).toString()));
            } catch (e) {
              reject(e);
            }
          });
        },
      );
      req.on("error", reject);
      req.end(body);
    });
  } catch {
    throw Error(
      "Lokales Bild fehlt. AUTOMATIC1111, API auf Port 7860, PNG-Ausgabe und Modell prüfen. Nach Zeitüberschreitung kann der Dienst weiterarbeiten.",
    );
  } finally {
    busy = false;
  }
}
