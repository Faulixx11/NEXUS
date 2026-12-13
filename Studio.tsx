import { record } from "./artifacts.ts";
import {
  project,
  readProject,
  sizes,
  soundtrack,
  type Aspect,
} from "./studioProject.ts";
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
  const { width: w, height: h } = canvas;
  const stacked = w !== 1280;
  const svg = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">`,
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
  box(0, 0, w, h, "#0a111c");
  for (let x = 80; x <= w - 80; x += 32)
    for (let y = 72; y < h - 70; y += 32) box(x, y, 1.3, 1.3, "#304050");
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
      const px = (stacked ? w / 2 : 920) + x * scale * (stacked ? 0.87 : 1),
        py =
          (stacked ? h * 0.34 : 355) +
          (y * Math.cos(tilt) - z * Math.sin(tilt)) *
            scale *
            (stacked ? 0.87 : 1);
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
  const rise =
    (stacked ? h - 420 - 254 : 0) + 20 * Math.exp(-(t - scene.start) * 5);
  label("N  /  0" + (i + 1), 80, 94, 23, accent, 250, true);
  box(80, 254 + rise, 70, 5, accent);
  label(scene.title, 76, 375 + rise, 108, "#f6fbff", 522, true);
  label(scene.subtitle, 80, 440 + rise, 26, "#bac8da", 510);
  label("MOTION     /     10 S", 80, h - 72, 18, "#98a9be");
  box(80, h - 39, w - 160, 3, "#293949");
  box(80, h - 39, (t * (w - 160)) / 10, 3, accent);
  return svg.join("") + "</svg>";
}
function download(blob: Blob, ext: string) {
  const url = URL.createObjectURL(blob),
    link = document.createElement("a");
  link.href = url;
  link.download = "NEXUS-Studio." + ext.toLowerCase();
  link.click();
  void record(blob, link.download);
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export default function Studio() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [list, set] = useState(scenes),
    [time, seek] = useState(0),
    [play, playing] = useState(false),
    [busy, recording] = useState(false),
    [status, message] = useState("");
  const [aspect, layout] = useState<Aspect>("16:9");
  const [width, height] = sizes[aspect];
  const [audio, sound] = useState<AudioBuffer | null>(null);
  const [format, choose] = useState("MP4");
  const [pending, wait] = useState(false);

  const audioCtx = useRef<AudioContext | null>(null);
  useEffect(
    () => () => {
      void audioCtx.current?.close();
    },
    [],
  );
  const options =
    typeof MediaRecorder === "undefined" ||
    typeof HTMLCanvasElement.prototype.captureStream !== "function"
      ? []
      : (audio
          ? [
              "video/mp4;codecs=avc1.42E01E,mp4a.40.2",
              "video/mp4",
              "video/webm;codecs=vp9,opus",
              "video/webm",
            ]
          : formats
        ).filter((type) => MediaRecorder.isTypeSupported(type));
  const mime =
    options.find((type) =>
      type.toLowerCase().startsWith("video/" + format.toLowerCase()),
    ) ?? options[0];
  const extension = mime?.startsWith("video/mp4") ? "MP4" : "WebM";
  function playAudio(offset: number, stream?: MediaStream) {
    if (!audio) return;
    const ctx = (audioCtx.current ??= new AudioContext());
    void ctx.resume();
    const node = ctx.createBufferSource();
    node.buffer = audio;
    if (stream) {
      const target = ctx.createMediaStreamDestination();
      node.connect(target);
      stream.addTrack(target.stream.getAudioTracks()[0]);
    } else node.connect(ctx.destination);
    node.start(0, offset);
    return node;
  }
  async function load(file: File, isAudio: boolean) {
    wait(true);
    try {
      if (isAudio) {
        sound(await soundtrack(file));
        message("Tonspur geladen · erste 10 s, Mono");
      } else {
        if (file.size > 660000) throw Error();
        const data = readProject(await file.text());
        layout(data.aspect);
        sound(data.audio);
        set(data.list);
        message("Projekt geladen");
      }
      seek(0);
    } catch {
      message(
        isAudio
          ? "Ungültige Audiodatei oder größer als 12 MB."
          : "Ungültiges Studio-Projekt.",
      );
    } finally {
      wait(false);
    }
  }
  const i = indexAt(time, list),
    scene = list[i];
  const update = (fields: Partial<typeof scene>) =>
    set(list.map((s, k) => (i === k ? { ...s, ...fields } : s)));
  const recorder = useRef<MediaRecorder | null>(null);
  useEffect(() => {
    render(canvas.current!, list, time);
  }, [time, list, aspect]);
  useEffect(
    () => () => {
      const r = recorder.current;
      if (r && r.state !== "inactive") r.stop();
    },
    [],
  );
  useEffect(() => {
    if (!play) return;
    const soundNode = busy ? undefined : playAudio(time >= 10 ? 0 : time);
    const origin = performance.now() - (time >= 10 ? 0 : time * 1000);
    let frame = 0;
    function tick() {
      const t = Math.min(10, (performance.now() - origin) / 1000);
      seek(t);
      if (t < 10) frame = requestAnimationFrame(tick);
      else playing(false);
    }
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      soundNode?.stop();
    };
  }, [play]);
  function movie() {
    if (!mime || !canvas.current) return;
    const stream = canvas.current.captureStream(30);
    try {
      playAudio(0, stream);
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
        <small>
          Lokal · {width} × {height} · 10 s
        </small>
      </div>
      <fieldset
        disabled={busy || play || pending}
        style={{ padding: 0, border: 0, minWidth: 0, margin: "0 0 16px" }}
        className="row"
      >
        <button onClick={() => download(project(list, aspect, audio), "JSON")}>
          Projekt speichern
        </button>
        {[false, true].map((a) => (
          <label key={String(a)} className="attach">
            {a ? "Tonspur laden" : "Projekt laden"}
            <input
              hidden
              type="file"
              accept={a ? "audio/*" : ".json"}
              onChange={(event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (file) void load(file, a);
              }}
            />
          </label>
        ))}
        {audio && <button onClick={() => sound(null)}>Ton entfernen</button>}
        <select
          aria-label="Seitenverhältnis"
          value={aspect}
          onChange={(e) => layout(e.target.value as Aspect)}
        >
          {Object.keys(sizes).map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        {mime && (
          <select
            aria-label="Videoformat"
            value={extension}
            onChange={(e) => choose(e.target.value)}
          >
            {["MP4", "WebM"]
              .filter((f) =>
                options.some((x) => x.startsWith("video/" + f.toLowerCase())),
              )
              .map((x) => (
                <option key={x}>{x}</option>
              ))}
          </select>
        )}
      </fieldset>
      <div className="row" style={{ alignItems: "start", gap: 18 }}>
        <div style={{ flex: "3 1 480px", minWidth: 0 }}>
          <canvas
            width={width}
            height={height}
            ref={canvas}
            aria-label="Animationsvorschau"
            style={{
              width: "100%",
              maxHeight: 520,
              objectFit: "contain",
              borderRadius: 14,
              display: "block",
            }}
          />
          <div className="row" style={{ margin: "12px 0" }}>
            <button
              disabled={busy || pending}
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
              disabled={busy || pending}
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
                disabled={busy || pending}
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
            disabled={play || busy || pending}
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
            {audio
              ? "Die Tonspur wird im Video und im Projekt gespeichert."
              : "Projekt als JSON sichern, bevor du diese Ansicht verlässt."}
          </small>
        </div>
      </div>
      <div className="row" style={{ marginTop: 18 }}>
        <button
          disabled={play || pending || busy}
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
          disabled={play || pending || busy}
          onClick={() =>
            canvas.current!.toBlob((blob) => blob && download(blob, "PNG"))
          }
        >
          PNG
        </button>
        {mime ? (
          <button
            className="primary"
            disabled={play || busy || pending}
            onClick={movie}
          >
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
