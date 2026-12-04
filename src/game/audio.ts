// Sound for the game: chiptune-style effects synthesised with the Web Audio API, plus optional
// owner-supplied files in public/assets/audio/: the background song and a recorded eating sound
// that replaces the synthesised crunch.
// Browsers only allow sound after a user gesture, so nothing plays until `unlockAudio` runs.

// The owner's file name has spaces, so it is URL-encoded.
const MUSIC_URL = `${import.meta.env.BASE_URL}assets/audio/${encodeURIComponent("Hee gaode mee.mp3")}`;
const MUSIC_VOLUME = 0.1;
const EFFECTS_VOLUME = 0.5;
const MUTE_KEY = "hee-goade-mee-muted";
// An optional recorded eating sound; when the file exists it replaces the synthesised crunch.
const EAT_URL = `${import.meta.env.BASE_URL}assets/audio/eat.mp3`;

export type Sfx =
  | "jump"
  | "bounce"
  | "land"
  | "stomp"
  | "treat"
  | "hit"
  | "splash"
  | "stroke"
  | "checkpoint"
  | "bump"
  | "sack"
  | "rescue"
  | "throw"
  | "crumb";

let context: AudioContext | null = null;
let effects: GainNode | null = null;
let noiseBuffer: AudioBuffer | null = null;
let eatSample: AudioBuffer | null = null;
const SAMPLE_MAX_SECONDS = 0.8;
let eatSampleRequested = false;
// The song element is shared through `window`, so when this module is hot-reloaded during
// development it picks up the element that is already playing instead of starting a second one.
type SongHolder = { __heeGoadeMeeSong?: HTMLAudioElement };
let music: HTMLAudioElement | null =
  typeof window === "undefined" ? null : ((window as SongHolder).__heeGoadeMeeSong ?? null);
// False once the song file failed to load (for example because it hasn't been added yet).
let musicAvailable = !music?.error;
// True if a hot reload found the song already playing.
let musicWanted = !!music && !music.paused;
let muted = readMuted();
const listeners = new Set<() => void>();

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === "true";
  } catch {
    return false;
  }
}

function ensureContext() {
  if (context) return context;
  if (typeof window === "undefined" || !window.AudioContext) return null;
  context = new AudioContext();
  effects = context.createGain();
  effects.gain.value = muted ? 0 : EFFECTS_VOLUME;
  effects.connect(context.destination);
  loadEatSample(context);
  return context;
}

function loadEatSample(ctx: AudioContext) {
  if (eatSampleRequested) return;
  eatSampleRequested = true;
  fetch(EAT_URL)
    .then((response) => (response.ok ? response.arrayBuffer() : Promise.reject()))
    .then((data) => ctx.decodeAudioData(data))
    .then((buffer) => {
      eatSample = buffer;
    })
    // No file (or not audio): keep the synthesised crunch.
    .catch(() => {});
}

function playSample(buffer: AudioBuffer, volume: number) {
  if (!context || !effects) return;
  const source = context.createBufferSource();
  const gain = context.createGain();
  source.buffer = buffer;
  // Cap long clips so quick pickups don't pile up, fading out the last 50 ms so the cut doesn't click.
  const length = Math.min(buffer.duration, SAMPLE_MAX_SECONDS);
  const end = context.currentTime + length;
  gain.gain.setValueAtTime(volume, Math.max(context.currentTime, end - 0.05));
  gain.gain.linearRampToValueAtTime(0, end);
  source.connect(gain).connect(effects);
  source.start(0, 0, length);
}

/** Call from a click or key press: wakes up audio and starts the song if it should play. */
export function unlockAudio() {
  const ctx = ensureContext();
  // "suspended" before the first gesture; iOS Safari can also leave it "interrupted" after a call.
  if (ctx && ctx.state !== "running") void ctx.resume();
  if (musicWanted) startMusic();
}

/** Starts (or keeps) the background song looping. Missing file = silently no music. */
export function startMusic() {
  musicWanted = true;
  if (muted || !musicAvailable || document.hidden) return;
  if (!music) {
    const song = new Audio(MUSIC_URL);
    song.loop = true;
    song.addEventListener("error", () => {
      musicAvailable = false;
      song.pause();
    });
    (window as SongHolder).__heeGoadeMeeSong = song;
    music = song;
  }
  music.volume = MUSIC_VOLUME;
  // Rejected until the first user gesture; unlockAudio retries.
  void music.play().catch(() => {});
}

export function stopMusic() {
  musicWanted = false;
  music?.pause();
}

export function isMuted() {
  return muted;
}

export function setMuted(next: boolean) {
  muted = next;
  try {
    localStorage.setItem(MUTE_KEY, String(next));
  } catch {
    // Remembering the choice is only a convenience.
  }
  if (effects) effects.gain.value = next ? 0 : EFFECTS_VOLUME;
  if (next) music?.pause();
  else if (musicWanted) startMusic();
  listeners.forEach((listener) => listener());
}

/** For React's useSyncExternalStore. */
export function subscribeMuted(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

// Pause the song in a background tab and pick it up again on return.
function onVisibilityChange() {
  if (document.hidden) music?.pause();
  else if (musicWanted) startMusic();
}
if (typeof document !== "undefined") {
  document.addEventListener("visibilitychange", onVisibilityChange);
  // On a development hot reload, drop the old module's listener so it can't restart the song.
  import.meta.hot?.dispose(() =>
    document.removeEventListener("visibilitychange", onVisibilityChange),
  );
}

interface ToneOptions {
  type?: OscillatorType;
  from: number;
  to?: number;
  start?: number;
  duration: number;
  volume?: number;
}

function tone({
  type = "square",
  from,
  to = from,
  start = 0,
  duration,
  volume = 0.15,
}: ToneOptions) {
  if (!context || !effects) return;
  const t = context.currentTime + start;
  const oscillator = context.createOscillator();
  const gain = context.createGain();
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(from, t);
  oscillator.frequency.exponentialRampToValueAtTime(to, t + duration);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  oscillator.connect(gain).connect(effects);
  oscillator.start(t);
  oscillator.stop(t + duration + 0.02);
}

interface NoiseOptions {
  start?: number;
  duration: number;
  volume?: number;
  filter?: BiquadFilterType;
  frequency?: number;
  q?: number;
}

function noise({
  start = 0,
  duration,
  volume = 0.2,
  filter = "lowpass",
  frequency = 1200,
  q = 1,
}: NoiseOptions) {
  if (!context || !effects) return;
  if (!noiseBuffer) {
    noiseBuffer = context.createBuffer(
      1,
      context.sampleRate,
      context.sampleRate,
    );
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const t = context.currentTime + start;
  const source = context.createBufferSource();
  const shaping = context.createBiquadFilter();
  const gain = context.createGain();
  source.buffer = noiseBuffer;
  shaping.type = filter;
  shaping.frequency.value = frequency;
  shaping.Q.value = q;
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + duration);
  source.connect(shaping).connect(gain).connect(effects);
  // Start at a random point in the buffer, so short grains don't all play the same noise.
  source.start(t, Math.random() * (noiseBuffer.duration - duration - 0.02));
  source.stop(t + duration + 0.02);
}

/** A quick run of notes, `gap` seconds apart. */
function arpeggio(
  notes: number[],
  gap: number,
  type: OscillatorType = "triangle",
  volume = 0.15,
) {
  notes.forEach((note, i) =>
    tone({ type, from: note, start: i * gap, duration: gap * 1.6, volume }),
  );
}

const SOUNDS: Record<Sfx, () => void> = {
  jump: () => tone({ from: 330, to: 660, duration: 0.12, volume: 0.1 }),
  bounce: () => {
    tone({
      type: "triangle",
      from: 220,
      to: 880,
      duration: 0.28,
      volume: 0.18,
    });
    tone({ from: 440, to: 1320, start: 0.03, duration: 0.2, volume: 0.05 });
  },
  land: () => noise({ duration: 0.07, volume: 0.12, frequency: 400 }),
  stomp: () => {
    noise({ duration: 0.1, volume: 0.25, frequency: 900 });
    tone({ from: 220, to: 80, duration: 0.12, volume: 0.12 });
  },
  // Eating a pepernoot: crunching is a crackle of many tiny clicks, not a smooth hiss. Each bite
  // is a dull jaw "chomp" plus a burst of short, randomly pitched noise grains; the bites get
  // smaller as the cookie goes. Randomised so no two pepernoten sound exactly alike.
  treat: () => {
    if (eatSample) return playSample(eatSample, 0.9);
    [0, 0.17, 0.32].forEach((start, bite) => {
      const size = 1 - bite * 0.3;
      tone({ type: "sine", from: 140, to: 70, start, duration: 0.06, volume: 0.16 * size });
      const grains = Math.round(14 * size);
      for (let i = 0; i < grains; i++) {
        noise({
          start: start + Math.random() * 0.09,
          duration: 0.004 + Math.random() * 0.006,
          volume: (0.15 + Math.random() * 0.25) * size,
          filter: "bandpass",
          frequency: 1800 + Math.random() * 3500,
          q: 2,
        });
      }
    });
  },
  hit: () => {
    tone({ from: 440, to: 110, duration: 0.35, volume: 0.12 });
    noise({ duration: 0.15, volume: 0.1, frequency: 700 });
  },
  splash: () => noise({ duration: 0.35, volume: 0.22, frequency: 1500 }),
  stroke: () =>
    tone({ type: "sine", from: 500, to: 900, duration: 0.08, volume: 0.06 }),
  checkpoint: () => arpeggio([523, 659, 784], 0.08, "triangle", 0.13),
  bump: () => tone({ from: 160, to: 90, duration: 0.1, volume: 0.14 }),
  sack: () => {
    noise({ duration: 0.12, volume: 0.15, frequency: 600 });
    arpeggio([392, 523, 659, 784], 0.07, "square", 0.08);
  },
  rescue: () => {
    noise({ duration: 0.12, volume: 0.15, frequency: 600 });
    arpeggio([523, 659, 784, 1047, 784, 1047], 0.11, "square", 0.09);
    tone({
      type: "triangle",
      from: 1047,
      start: 0.66,
      duration: 0.5,
      volume: 0.12,
    });
  },
  throw: () => {
    noise({
      duration: 0.15,
      volume: 0.07,
      filter: "highpass",
      frequency: 2000,
    });
    tone({ type: "sine", from: 300, to: 700, duration: 0.15, volume: 0.05 });
  },
  crumb: () =>
    noise({
      duration: 0.05,
      volume: 0.08,
      filter: "bandpass",
      frequency: 1500,
    }),
};

export function playSfx(sound: Sfx) {
  if (muted) return;
  const ctx = ensureContext();
  if (!ctx || ctx.state !== "running") return;
  SOUNDS[sound]();
}
