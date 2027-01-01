// Fully synthesised audio: music sequencer, sound effects and character "voices".
export type Track = "menu" | "explore" | "tension" | "victory" | null;
export type Sfx =
  | "click" | "step" | "door" | "pickup" | "discover" | "wrong" | "correct" | "meow" | "funny"
  | "victory" | "fail" | "page" | "drawer" | "paper" | "achievement" | "squeak";

let ctx: AudioContext | null = null;
let master: GainNode, musicBus: GainNode, sfxBus: GainNode, voiceBus: GainNode;
let vol = { music: 0.5, sfx: 0.8, voice: 0.7, muted: false };
let track: Track = null;
let step = 0;
let nextTime = 0;
let timer: number | undefined;

const hz = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export function initAudio() {
  if (ctx) {
    if (ctx.state === "suspended") void ctx.resume();
    return;
  }
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AC) return;
  ctx = new AC();
  master = ctx.createGain();
  master.connect(ctx.destination);
  musicBus = ctx.createGain();
  sfxBus = ctx.createGain();
  voiceBus = ctx.createGain();
  [musicBus, sfxBus, voiceBus].forEach((g) => g.connect(master));
  setVolumes(vol);
  nextTime = ctx.currentTime + 0.1;
  timer ??= window.setInterval(schedule, 60);
}

export function setVolumes(v: typeof vol) {
  vol = v;
  if (!ctx) return;
  master.gain.value = v.muted ? 0 : 1;
  musicBus.gain.value = v.music * 0.55;
  sfxBus.gain.value = v.sfx;
  voiceBus.gain.value = v.voice;
}

export function setTrack(t: Track) {
  if (t === track) return;
  track = t;
  step = 0;
}

function tone(bus: GainNode, freq: number, at: number, dur: number, type: OscillatorType, gain: number, slideTo?: number) {
  if (!ctx) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(bus);
  o.start(at);
  o.stop(at + dur + 0.02);
}

function noise(bus: GainNode, at: number, dur: number, gain: number, cutoff: number) {
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const s = ctx.createBufferSource();
  s.buffer = buf;
  const f = ctx.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.value = cutoff;
  const g = ctx.createGain();
  g.gain.value = gain;
  s.connect(f).connect(g).connect(bus);
  s.start(at);
}

// Each track: tempo, bass line and melody (MIDI numbers, 0 = rest), 32 eighth notes.
const SONGS = {
  menu: {
    bpm: 112,
    bass: [45, 0, 52, 0, 48, 0, 52, 0, 43, 0, 50, 0, 47, 0, 50, 0, 41, 0, 48, 0, 45, 0, 48, 0, 40, 0, 47, 0, 44, 0, 47, 0],
    mel: [69, 0, 72, 76, 0, 75, 76, 0, 74, 0, 71, 67, 0, 0, 0, 0, 65, 0, 69, 72, 0, 71, 72, 0, 71, 68, 64, 0, 68, 0, 71, 0],
  },
  explore: {
    bpm: 92,
    bass: [38, 0, 0, 45, 41, 0, 45, 0, 38, 0, 0, 45, 44, 45, 0, 0, 43, 0, 0, 50, 46, 0, 50, 0, 45, 0, 0, 40, 41, 43, 45, 0],
    mel: [0, 0, 62, 0, 0, 65, 0, 0, 69, 68, 69, 0, 0, 0, 0, 0, 0, 0, 67, 0, 0, 70, 0, 0, 69, 0, 65, 0, 64, 0, 0, 0],
  },
  tension: {
    bpm: 100,
    bass: [36, 36, 0, 36, 36, 0, 39, 0, 36, 36, 0, 36, 42, 0, 41, 0, 34, 34, 0, 34, 34, 0, 37, 0, 35, 35, 0, 35, 35, 0, 38, 0],
    mel: [72, 0, 0, 0, 75, 0, 0, 0, 78, 0, 77, 0, 0, 0, 0, 0, 70, 0, 0, 0, 73, 0, 0, 0, 74, 0, 0, 71, 0, 0, 0, 0],
  },
  victory: {
    bpm: 132,
    bass: [48, 0, 55, 0, 52, 0, 55, 0, 53, 0, 57, 0, 55, 0, 59, 0, 48, 0, 55, 0, 57, 0, 52, 0, 53, 0, 55, 0, 48, 55, 60, 0],
    mel: [72, 76, 79, 0, 84, 0, 79, 0, 81, 0, 84, 81, 79, 0, 74, 0, 72, 76, 79, 0, 81, 79, 76, 0, 77, 81, 79, 74, 72, 0, 72, 0],
  },
};

function schedule() {
  if (!ctx || ctx.state !== "running") return;
  if (nextTime < ctx.currentTime) nextTime = ctx.currentTime + 0.05;
  while (nextTime < ctx.currentTime + 0.2) {
    if (!track) {
      nextTime += 0.2;
      continue;
    }
    const s = SONGS[track];
    const i = step % 32;
    const len = 60 / s.bpm / 2;
    if (s.bass[i]) tone(musicBus, hz(s.bass[i]), nextTime, len * 1.6, "triangle", 0.32);
    if (s.mel[i]) {
      tone(musicBus, hz(s.mel[i]), nextTime, len * 1.4, "square", 0.045);
      tone(musicBus, hz(s.mel[i]), nextTime, len * 2.2, "sine", 0.1);
    }
    if (i % 4 === 2) noise(musicBus, nextTime, 0.05, 0.07, 7000);
    nextTime += len;
    step++;
  }
}

export function sfx(name: Sfx) {
  if (!ctx) return;
  const t = ctx.currentTime;
  const b = sfxBus;
  const seq = (notes: number[], gap: number, type: OscillatorType = "triangle", g = 0.22, dur = 0.22) =>
    notes.forEach((n, i) => tone(b, hz(n), t + i * gap, dur, type, g));
  switch (name) {
    case "click": tone(b, 520, t, 0.08, "triangle", 0.2, 800); break;
    case "step": noise(b, t, 0.07, 0.16, 600 + Math.random() * 300); break;
    case "door": tone(b, 130, t, 0.45, "sawtooth", 0.07, 220); noise(b, t + 0.42, 0.18, 0.5, 400); break;
    case "pickup": seq([72, 79], 0.07); break;
    case "discover": seq([67, 71, 74, 79, 83], 0.09, "triangle", 0.22, 0.4); break;
    case "correct": seq([72, 76, 79, 84], 0.07, "square", 0.08); break;
    case "wrong": tone(b, 180, t, 0.3, "sawtooth", 0.14, 90); break;
    case "meow": tone(b, 520, t, 0.18, "sawtooth", 0.07, 900); tone(b, 900, t + 0.18, 0.35, "sawtooth", 0.07, 420); break;
    case "funny": tone(b, 200, t, 0.3, "sine", 0.3, 760); tone(b, 760, t + 0.3, 0.2, "sine", 0.22, 300); break;
    case "victory": seq([60, 64, 67, 72, 67, 72, 76, 79], 0.14, "square", 0.1, 0.35); break;
    case "fail": [62, 61, 60].forEach((n, i) => tone(b, hz(n - 12), t + i * 0.35, 0.33, "sawtooth", 0.15)); tone(b, hz(47), t + 1.05, 0.9, "sawtooth", 0.17, hz(44)); break;
    case "page": noise(b, t, 0.18, 0.25, 3500); break;
    case "paper": noise(b, t, 0.1, 0.3, 2500); break;
    case "drawer": noise(b, t, 0.35, 0.3, 900); tone(b, 300, t + 0.3, 0.1, "square", 0.1); break;
    case "achievement": seq([76, 81, 85, 88], 0.11, "sine", 0.25, 0.5); break;
    case "squeak": tone(b, 900, t, 0.12, "sine", 0.2, 1500); break;
  }
}

const VOICES: Record<string, [number, OscillatorType]> = {
  you: [330, "triangle"],
  detective: [330, "triangle"],
  bob: [420, "sawtooth"],
  grandma: [520, "triangle"],
  penguin: [180, "square"],
  steve: [260, "square"],
};

export function blip(who: string) {
  if (!ctx) return;
  const [f, type] = VOICES[who] ?? VOICES.you;
  const j = f * (0.85 + Math.random() * 0.35);
  tone(voiceBus, j, ctx.currentTime, 0.065, type, type === "triangle" ? 0.16 : 0.055, j * (who === "bob" ? 1.25 : 0.95));
}
