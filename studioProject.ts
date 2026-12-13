export const sizes = {
  "16:9": [1280, 720],
  "1:1": [960, 960],
  "9:16": [720, 1280],
};
export type Aspect = keyof typeof sizes;
type Scene = { title: string; subtitle: string; start: number; color: string };
export function readProject(text: string) {
  const data = JSON.parse(text);
  if (
    data?.version !== 2 ||
    !Object.hasOwn(sizes, data.aspect) ||
    typeof data.aspect !== "string" ||
    !Array.isArray(data.scenes) ||
    data.scenes.length !== 3
  )
    throw Error("Projektformat");
  let prev = -1;
  const list: Scene[] = data.scenes.map(
    ({ title, subtitle, start, color }: Scene, i: number) => {
      if (
        !Number.isInteger(start) ||
        start <= prev ||
        start >= 10 ||
        (!i && start !== 0) ||
        typeof color !== "string" ||
        !/^#[a-f0-9]{6}$/i.test(color) ||
        typeof title !== "string" ||
        title.length > 28 ||
        typeof subtitle !== "string" ||
        subtitle.length > 64 ||
        /[\u0000-\u001f]/.test(title + subtitle)
      )
        throw Error("Ungültige Szene");
      prev = start;
      return { title, subtitle, start, color };
    },
  );
  let audio: AudioBuffer | null = null;
  if (data.pcm !== null) {
    if (typeof data.pcm !== "string" || data.pcm.length > 640000)
      throw Error("Tonspur");
    const decoded = atob(data.pcm);
    if (decoded.length % 2 !== 0 || !decoded.length) throw Error("Audiodaten");
    audio = new AudioBuffer({
      length: decoded.length / 2,
      sampleRate: 24000,
      numberOfChannels: 1,
    });
    const samples = audio.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const raw =
        decoded.charCodeAt(2 * i) + 256 * decoded.charCodeAt(2 * i + 1);
      samples[i] = (raw >= 32768 ? raw - 65536 : raw) / 32768;
    }
  }
  return { list, aspect: data.aspect as Aspect, audio };
}
export function project(
  scenes: Scene[],
  aspect: Aspect,
  audio: AudioBuffer | null,
) {
  let pcm = null;
  if (audio) {
    let raw = "";
    for (const sample of audio.getChannelData(0)) {
      const value = Math.max(
        -32768,
        Math.min(32767, Math.round(sample * 32768)),
      );
      raw += String.fromCharCode(value & 255, (value >> 8) & 255);
    }
    pcm = btoa(raw);
  }
  return new Blob([JSON.stringify({ version: 2, scenes, aspect, pcm })], {
    type: "application/json",
  });
}
export async function soundtrack(file: File) {
  if (file.size > 12000000) throw Error("Tonspur zu groß");
  const clip = new OfflineAudioContext(1, 240000, 24000);
  const buffer = await clip.decodeAudioData(await file.arrayBuffer());
  const source = clip.createBufferSource();
  source.buffer = buffer;
  source.connect(clip.destination);
  source.start();
  return clip.startRendering();
}
