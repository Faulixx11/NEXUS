import { useEffect, useRef, useState } from "react";
import { Download, Pause, Play, RotateCcw } from "lucide-react";

const scenes = [
  {
    title: "NEXUS",
    subtitle: "Ein Gedanke setzt alles in Bewegung.",
    color: "#6aebc4",
    start: 0,
  },
  {
    title: "Fokus",
    subtitle: "Viele Perspektiven. Ein gemeinsames Ziel.",
    color: "#a89aff",
    start: 3,
  },
  {
    title: "Wirkung",
    subtitle: "Aus Ideen werden Ergebnisse.",
    color: "#ffb266",
    start: 7,
  },
];
const formats = [
  "video/mp4;codecs=avc1.42E01E",
  "video/mp4",
  "video/webm;codecs=vp9",
  "video/webm",
];
const mime =
  typeof MediaRecorder !== "undefined" &&
  typeof HTMLCanvasElement.prototype.captureStream === "function"
    ? formats.find((f) => MediaRecorder.isTypeSupported(f))
    : undefined;
const extension = mime?.startsWith("video/mp4") ? "MP4" : "WebM";
const indexAt = (time: number, list: typeof scenes) =>
  time >= list[2].start ? 2 : time >= list[1].start ? 1 : 0;

function render(
  canvas: HTMLCanvasElement,
  list: typeof scenes,
  t: number,
  vector = false,
) {
  const ctx = canvas.getContext("2d")!;
  const i = indexAt(t, list),
    scene = list[i],
    accent = scene.color;
  const svg = [
    '<svg xmlns="http://www.w3.org/2000/svg" width="1280" height="720" viewBox="0 0 1280 720">',
  ];
  function box(x: number, y: number, w: number, h: number, color: string) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
    if (vector)
      svg.push(
        `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${color}"/>`,
      );
  }
  function label(
    value: string,
    x: number,
    y: number,
    size: number,
    color: string,
    width = 550,
    bold = false,
  ) {
    const font = bold ? "700" : "400";
    ctx.font = font + " " + size + "px Arial,sans-serif";
    const actual = Math.floor(
      size * Math.min(1, width / Math.max(ctx.measureText(value).width, 1)),
    );
    ctx.font = font + " " + actual + "px Arial,sans-serif";
    ctx.fillStyle = color;
    ctx.fillText(value, x, y, width);
    if (vector) {
      const escaped = value
        .replaceAll("&", "&amp;")
        .replaceAll("<", "&lt;")
        .replaceAll(">", "&gt;");
      svg.push(
        `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${actual}" font-weight="${font}" fill="${color}">${escaped}</text>`,
      );
    }
  }
  box(0, 0, 1280, 720, "#0a111c");
  for (let x = 80; x <= 1200; x += 32)
    for (let y = 72; y < 650; y += 32) box(x, y, 1.3, 1.3, "#304050");
  const angle = (t * Math.PI) / 5;
  // Rotating toroidal wireframe with a traveling wave along the ring.
  for (let ring = 0; ring < 98; ring++) {
    const a = (ring * Math.PI) / 49,
      phase = angle + a;
    const r = 173 + 28 * Math.cos(3 * a + angle * 2),
      tube = 79 + 23 * Math.sin(5 * a + angle * 3);
    const tilt = 0.52 + 0.43 * Math.cos(angle * 2);
    const opacity = 0.27 + 0.7 * (0.5 + 0.5 * Math.sin(phase * 2));
    let path = "";
    ctx.globalAlpha = opacity;
    ctx.lineWidth = 1.65;
    ctx.strokeStyle = ring % 13 === 0 ? "#ffffff" : accent;
    ctx.beginPath();
    for (let n = 0; n < 56; n++) {
      const u = (n * Math.PI) / 28,
        rad = r + tube * Math.cos(u);
      const x = rad * Math.cos(phase),
        y = rad * Math.sin(phase),
        z = tube * Math.sin(u) + 46 * Math.cos(a * 2 - angle);
      const scale = 1100 / (1100 - y * Math.sin(tilt) - z * Math.cos(tilt));
      const px = 920 + x * scale,
        py = 355 + (y * Math.cos(tilt) - z * Math.sin(tilt)) * scale;
      if (n === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
      if (vector) path += (n ? "L" : "M") + px.toFixed(2) + " " + py.toFixed(2);
    }
    ctx.closePath();
    ctx.stroke();
    if (vector)
      svg.push(
        `<path d="${path}Z" fill="none" stroke="${ctx.strokeStyle}" stroke-width="1.65" opacity="${opacity}"/>`,
      );
  }
  ctx.globalAlpha = 1;
  const rise = 20 * Math.exp(-(t - scene.start) * 5);
  label("N  /  0" + (i + 1), 80, 94, 23, accent, 250, true);
  box(80, 254 + rise, 70, 5, accent);
  label(scene.title, 76, 375 + rise, 108, "#f6fbff", 522, true);
  label(scene.subtitle, 80, 440 + rise, 26, "#bac8da", 510);
  label("MOTION     /     10 S", 80, 648, 18, "#98a9be");
  box(80, 681, 1120, 3, "#293949");
  box(80, 681, t * 112, 3, accent);
  return svg.join("") + "</svg>";
}
function download(blob: Blob, ext: string) {
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = "NEXUS-Studio." + ext.toLowerCase();
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export default function Studio() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [list, set] = useState(scenes),
    [time, seek] = useState(0),
    [play, playing] = useState(false),
    [busy, recording] = useState(false),
    [status, message] = useState("");
  const i = indexAt(time, list),
    scene = list[i];
  const update = (fields: Partial<typeof scene>) =>
    set(list.map((s, k) => (i === k ? { ...s, ...fields } : s)));
  const recorder = useRef<MediaRecorder | null>(null);
  useEffect(() => {
    render(canvas.current!, list, time);
  }, [time, list]);
  useEffect(
    () => () => {
      const r = recorder.current;
      if (r && r.state !== "inactive") r.stop();
    },
    [],
  );
  useEffect(() => {
    if (!play) return;
    const origin = performance.now() - (time >= 10 ? 0 : time * 1000);
    let frame = 0;
    function tick() {
      const t = Math.min(10, (performance.now() - origin) / 1000);
      seek(t);
      if (t < 10) frame = requestAnimationFrame(tick);
      else playing(false);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [play]);
  function movie() {
    if (!mime || !canvas.current) return;
    const stream = canvas.current.captureStream(30);
    try {
      const r = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 5000000,
      });
      const chunks: Blob[] = [];
      recorder.current = r;
      let failed = false;
      r.ondataavailable = (event) => {
        if (event.data.size) chunks.push(event.data);
      };
      r.onerror = () => {
        failed = true;
      };
      r.onstop = () => {
        clearTimeout(timer);
        stream.getTracks().forEach((track) => track.stop());
        if (!canvas.current) return;
        recording(false);
        playing(false);
        if (failed || !chunks.length) {
          message("Aufnahme fehlgeschlagen.");
          return;
        }
        seek(10);
        download(new Blob(chunks, { type: mime }), extension);
        message("Video erstellt · " + extension);
      };
      render(canvas.current, list, 0);
      r.start();
      const timer = setTimeout(() => {
        if (r.state === "recording") r.stop();
      }, 10000);
      seek(0);
      recording(true);
      playing(true);
      message("Aufnahme läuft · Studio bitte im Vordergrund lassen.");
    } catch {
      stream.getTracks().forEach((track) => track.stop());
      message("Dieser Browser unterstützt die Aufnahme nicht.");
    }
  }
  return (
    <div>
      <div className="section">
        <h2>Motion Studio</h2>
        <small>Lokal · 1280 × 720 · 10 s</small>
      </div>
      <div className="row" style={{ alignItems: "start", gap: 18 }}>
        <div style={{ flex: "3 1 480px", minWidth: 0 }}>
          <canvas
            width={1280}
            height={720}
            ref={canvas}
            aria-label="Animationsvorschau"
            style={{ width: "100%", borderRadius: 14, display: "block" }}
          />
          <div className="row" style={{ margin: "12px 0" }}>
            <button
              disabled={busy}
              aria-label={play ? "Pause" : "Abspielen"}
              onClick={() => playing(!play)}
            >
              {play ? <Pause /> : <Play />}
            </button>
            <input
              aria-label="Zeitposition"
              type="range"
              min={0}
              max={10}
              step={0.01}
              value={time}
              style={{
                accentColor: scene.color,
                padding: 0,
                flex: 1,
                minWidth: 50,
              }}
              disabled={busy}
              onChange={(e) => {
                playing(false);
                seek(+e.target.value);
              }}
            />
            <span style={{ fontVariantNumeric: "tabular-nums" }}>
              {time.toFixed(2)} s
            </span>
          </div>
          <div style={{ display: "flex", gap: 5 }}>
            {list.map((s, k) => (
              <button
                disabled={busy}
                key={k}
                aria-pressed={i === k}
                style={{
                  flex: (list[k + 1]?.start ?? 10) - s.start,
                  minWidth: 0,
                  borderTop: "3px solid " + s.color,
                  background: k === i ? s.color + "21" : undefined,
                }}
                onClick={() => {
                  playing(false);
                  seek(s.start);
                }}
              >
                <span
                  style={{
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    textOverflow: "ellipsis",
                  }}
                >
                  {s.start}s · {s.title}
                </span>
              </button>
            ))}
          </div>
        </div>
        <div className="panel" style={{ flex: "1 1 225px", minWidth: 0 }}>
          <strong>Szene 0{i + 1}</strong>
          <fieldset
            disabled={play || busy}
            style={{
              display: "grid",
              gap: 12,
              border: 0,
              padding: 0,
              margin: "16px 0",
              minWidth: 0,
            }}
          >
            <label>
              Titel
              <input
                maxLength={28}
                style={{ width: "100%" }}
                value={scene.title}
                onChange={(e) => update({ title: e.target.value })}
              />
            </label>
            <label>
              Untertitel
              <input
                maxLength={64}
                style={{ width: "100%" }}
                value={scene.subtitle}
                onChange={(e) => update({ subtitle: e.target.value })}
              />
            </label>
            <label className="row">
              Akzent
              <input
                type="color"
                style={{ padding: 2, height: 35 }}
                value={scene.color}
                onChange={(e) => update({ color: e.target.value })}
              />
            </label>
            {i > 0 && (
              <label>
                Start · {scene.start} s
                <input
                  type="range"
                  style={{ width: "100%", padding: 0 }}
                  min={list[i - 1].start + 1}
                  max={(list[i + 1]?.start ?? 10) - 1}
                  value={scene.start}
                  onChange={(e) => {
                    update({ start: +e.target.value });
                    seek(+e.target.value);
                  }}
                />
              </label>
            )}
            <button
              onClick={() => {
                if (confirm("Alle Szenen zurücksetzen?")) {
                  set(scenes);
                  seek(0);
                }
              }}
            >
              <RotateCcw />
              Zurücksetzen
            </button>
          </fieldset>
          <small>
            Vorlage · Änderungen gelten bis zum Verlassen der Ansicht.
          </small>
        </div>
      </div>
      <div className="row" style={{ marginTop: 18 }}>
        <button
          disabled={play}
          onClick={() =>
            download(
              new Blob([render(canvas.current!, list, time, true)], {
                type: "image/svg+xml",
              }),
              "SVG",
            )
          }
        >
          SVG
        </button>
        <button
          disabled={play}
          onClick={() =>
            canvas.current!.toBlob((blob) => blob && download(blob, "PNG"))
          }
        >
          PNG
        </button>
        {mime ? (
          <button className="primary" disabled={play || busy} onClick={movie}>
            <Download />
            Video · {extension}
          </button>
        ) : (
          <small>Videoaufnahme in diesem Browser nicht verfügbar.</small>
        )}
        <small role="status">{status}</small>
      </div>
    </div>
  );
}
