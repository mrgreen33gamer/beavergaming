// Helicopter sound: Web Audio for the rotor and SFX, HTMLAudioElement for biome music.

import { isMuted as platformMuted, subscribeMute } from "@/lib/platform/audio";

let ctx: AudioContext | null = null;
let muted = false;
let rotorOsc: OscillatorNode | null = null;
let rotorLfo: OscillatorNode | null = null;
let rotorGain: GainNode | null = null;
let rotorWanted = false;

function silenced() {
  return muted || platformMuted();
}

function applyRotorGain() {
  if (rotorOsc) rotorOsc.frequency.value = 82;
  if (rotorGain) rotorGain.gain.value = silenced() ? 0 : 0.04;
}

type AudioContextCtor = typeof AudioContext;

function createAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const webkit = (window as Window & { webkitAudioContext?: AudioContextCtor }).webkitAudioContext;
  const Ctor = window.AudioContext ?? webkit;
  if (!Ctor) return null;
  try {
    return new Ctor();
  } catch {
    return null;
  }
}

function ensureContext(): AudioContext | null {
  if (ctx && ctx.state === "closed") {
    ctx = null;
    rotorOsc = null;
    rotorLfo = null;
    rotorGain = null;
  }
  if (!ctx) ctx = createAudioContext();
  return ctx;
}

function playSilentUnlock(context: AudioContext) {
  try {
    const buffer = context.createBuffer(1, 1, context.sampleRate);
    buffer.getChannelData(0)[0] = 0;
    const src = context.createBufferSource();
    src.buffer = buffer;
    src.connect(context.destination);
    src.start(0);
  } catch {
    // A thrown unlock blip must not block music or the rotor.
  }
}

function resumeContext(context: AudioContext) {
  try {
    const pending = context.resume() as Promise<void> | undefined;
    if (pending && typeof pending.catch === "function") {
      void pending.catch(() => { /* next gesture retries */ });
    }
  } catch {
    // resume() can throw if the context was closed between checks.
  }
}

function beginRotor() {
  if (!ctx || rotorOsc || !rotorWanted) return;
  let osc: OscillatorNode | null = null;
  let lfo: OscillatorNode | null = null;
  try {
    osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = "sine";
    osc.frequency.value = 82;
    gain.gain.value = silenced() ? 0 : 0.04;
    lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.frequency.value = 12;
    lfoGain.gain.value = 6;
    lfo.connect(lfoGain).connect(osc.frequency);
    lfo.start();
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    rotorOsc = osc;
    rotorGain = gain;
    rotorLfo = lfo;
  } catch {
    try { osc?.stop(); } catch { /* not started */ }
    try { lfo?.stop(); } catch { /* not started */ }
  }
}

// ===== Init (call on first user gesture) =====
export function initAudio() {
  const context = ensureContext();
  if (!context) return;
  resumeContext(context);
  playSilentUnlock(context);
  if (rotorWanted) beginRotor();
}

export function setMuted(m: boolean) {
  muted = m;
  applyRotorGain();
  setMusicMuted(silenced());
}

export function isMuted() { return silenced(); }

// ===== Helpers =====
function tone(
  freq: number,
  dur: number,
  vol = 0.08,
  type: OscillatorType = "square",
  delay = 0
) {
  if (!ctx || silenced()) return;
  const t = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(vol, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur);
}

// ===== Sound effects =====

export function playGemCollect() {
  tone(880, 0.09, 0.06, "square");
  tone(1100, 0.09, 0.05, "square", 0.05);
}

export function playGoldGem() {
  tone(880, 0.07, 0.06, "square");
  tone(1100, 0.07, 0.05, "square", 0.06);
  tone(1320, 0.10, 0.05, "square", 0.12);
  tone(1760, 0.14, 0.04, "square", 0.18);
}

export function playPowerUp() {
  tone(330, 0.12, 0.05, "triangle");
  tone(440, 0.12, 0.05, "triangle", 0.08);
  tone(660, 0.12, 0.05, "triangle", 0.16);
  tone(880, 0.18, 0.04, "triangle", 0.24);
}

export function playCrash() {
  if (!ctx || silenced()) return;
  const dur = 0.35;
  const bufSize = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufSize, 1.8);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const gain = ctx.createGain();
  gain.gain.value = 0.18;
  src.connect(gain).connect(ctx.destination);
  src.start();
  // Low boom underneath
  tone(80, 0.3, 0.12, "sine");
}

export function playNearMiss() {
  tone(600, 0.06, 0.04, "sawtooth");
  tone(1000, 0.05, 0.03, "sawtooth", 0.03);
}

export function playBiomeTransition() {
  tone(330, 0.15, 0.04, "triangle");
  tone(440, 0.15, 0.04, "triangle", 0.08);
  tone(550, 0.15, 0.04, "triangle", 0.16);
  tone(660, 0.20, 0.04, "triangle", 0.24);
  tone(880, 0.25, 0.03, "triangle", 0.32);
}

export function playComboUp() {
  tone(1200, 0.06, 0.04, "square");
  tone(1600, 0.08, 0.04, "square", 0.05);
}

export function playLifeLost() {
  tone(300, 0.15, 0.10, "square");
  tone(200, 0.20, 0.08, "square", 0.12);
  tone(120, 0.30, 0.06, "square", 0.24);
}

export function playGreenGem() {
  tone(660, 0.08, 0.06, "square");
  tone(880, 0.10, 0.05, "square", 0.06);
}

export function playRedGem() {
  tone(740, 0.07, 0.07, "square");
  tone(990, 0.08, 0.06, "square", 0.05);
  tone(1200, 0.10, 0.05, "square", 0.10);
}

export function playSawBuzz() {
  if (!ctx || silenced()) return;
  const dur = 0.12;
  const bufSize = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) {
    // Harsh grinding: mix noise + sawtooth
    const saw = ((i * 200 / ctx.sampleRate) % 1) * 2 - 1;
    const noise = Math.random() * 2 - 1;
    data[i] = (saw * 0.5 + noise * 0.5) * Math.pow(1 - i / bufSize, 0.8);
  }
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const gain = ctx.createGain();
  gain.gain.value = 0.04;
  src.connect(gain).connect(ctx.destination);
  src.start();
}

// ===== Rotor (continuous loop) =====

export function startRotor() {
  rotorWanted = true;
  ensureContext();
  beginRotor();
}

export function stopRotor() {
  rotorWanted = false;
  try {
    rotorOsc?.stop();
    rotorLfo?.stop();
  } catch {
    // already stopped
  }
  rotorOsc = null;
  rotorLfo = null;
  rotorGain = null;
}

// ===== Background music =====
//
// One HTMLAudioElement per biome, loaded from /music/ on the network.
// The service worker must not answer these requests. No crossOrigin: these
// are same-origin files, and anonymous without CORS headers mutes the element.

const MUSIC_TRACKS: Record<number, string> = {
  0: "/music/cave.mp3",
  1: "/music/dawn.mp3",
  2: "/music/deep-ocean.mp3",
  3: "/music/storm.mp3",
  4: "/music/volcano.mp3",
  5: "/music/neon-city.mp3",
  6: "/music/deep-space.mp3",
};

const MUSIC_TARGET_VOL = 0.32;
const MUSIC_FADE_MS = 520;

type Track = { el: HTMLAudioElement; key: number };
type Fade = { el: HTMLAudioElement; from: number; to: number; start: number };

const elements = new Map<number, HTMLAudioElement>();

let activeTrack: Track | null = null;
let outgoingEl: HTMLAudioElement | null = null;
let musicMuted = false;
let musicPaused = false;
let unlockArmed = false;
let musicPreloaded = false;
const fades: Fade[] = [];
let fadeRaf = 0;

function clamp01(v: number): number {
  if (!Number.isFinite(v) || v < 0) return 0;
  if (v > 1) return 1;
  return v;
}
function setVolume(el: HTMLAudioElement, v: number) {
  try { el.volume = clamp01(v); } catch { /* Firefox throws IndexSizeError outside [0,1] */ }
}

function desiredMusicVolume(): number {
  return musicMuted ? 0 : MUSIC_TARGET_VOL;
}

function clearFades(el?: HTMLAudioElement) {
  if (!el) {
    fades.length = 0;
    return;
  }
  for (let i = fades.length - 1; i >= 0; i--) {
    if (fades[i].el === el) fades.splice(i, 1);
  }
}

function runFades(now: number) {
  fadeRaf = 0;
  const keep: Fade[] = [];
  for (const f of fades) {
    const t = Math.min(1, (now - f.start) / MUSIC_FADE_MS);
    setVolume(f.el, f.from + (f.to - f.from) * t);
    if (t < 1) {
      keep.push(f);
    } else if (f.to === 0 && f.el !== activeTrack?.el) {
      try { f.el.pause(); } catch { /* already stopped */ }
      if (outgoingEl === f.el) outgoingEl = null;
    }
  }
  fades.length = 0;
  for (const f of keep) fades.push(f);
  if (fades.length > 0 && typeof requestAnimationFrame !== "undefined") {
    fadeRaf = requestAnimationFrame(runFades);
  }
}

function ensureFadeLoop() {
  if (fadeRaf || typeof requestAnimationFrame === "undefined") return;
  fadeRaf = requestAnimationFrame(runFades);
}

function fadeVolume(el: HTMLAudioElement, to: number) {
  clearFades(el);
  fades.push({ el, from: el.volume, to, start: performance.now() });
  ensureFadeLoop();
}

function preloadMusic() {
  if (musicPreloaded) return;
  musicPreloaded = true;
  for (const key of Object.keys(MUSIC_TRACKS)) elementFor(Number(key));
}

function elementFor(biomeIdx: number): HTMLAudioElement | null {
  if (typeof Audio === "undefined") return null;
  const cached = elements.get(biomeIdx);
  if (cached) return cached;
  const url = MUSIC_TRACKS[biomeIdx];
  if (!url) return null;
  try {
    const el = new Audio();
    el.loop = true;
    el.preload = "auto";
    (el as HTMLAudioElement & { playsInline?: boolean }).playsInline = true;
    el.setAttribute("playsinline", "");
    el.setAttribute("webkit-playsinline", "");
    setVolume(el, desiredMusicVolume());
    el.src = url;
    el.addEventListener("error", () => {
      console.warn(`[helicopter music] biome ${biomeIdx} (${url}) failed to load — check /public${url}`);
    });
    elements.set(biomeIdx, el);
    return el;
  } catch (err) {
    console.warn(`[helicopter music] could not create audio for biome ${biomeIdx}:`, err);
    return null;
  }
}

function reloadTrack(t: Track) {
  const url = MUSIC_TRACKS[t.key];
  if (!url) return;
  try {
    t.el.src = url;
    t.el.load();
  } catch {
    // leave the element; the next gesture calls play() again
  }
}

function isNotAllowed(err: unknown): boolean {
  return !!err && typeof err === "object" && (err as { name?: string }).name === "NotAllowedError";
}

function onPlaySuccess(t: Track) {
  if (activeTrack !== t || musicPaused) return;
  disarmUnlock();
  fadeVolume(t.el, desiredMusicVolume());
  if (outgoingEl && outgoingEl !== t.el) {
    const old = outgoingEl;
    outgoingEl = null;
    fadeVolume(old, 0);
  }
}

function onPlayFailed(t: Track, err: unknown) {
  // A replaced or paused track rejects with AbortError. That is not a failure
  // of the track now playing, and must not re-arm the unlock listener.
  if (activeTrack !== t || musicPaused) return;
  if (t.el.error) reloadTrack(t);
  if (!isNotAllowed(err)) {
    console.warn(`[helicopter music] play() failed for biome ${t.key}:`, err);
  }
  armUnlock();
}

function tryPlay(t: Track) {
  if (activeTrack !== t || musicPaused) return;
  let pending: Promise<void> | undefined;
  try {
    pending = t.el.play() as Promise<void> | undefined;
  } catch (err) {
    onPlayFailed(t, err);
    return;
  }
  if (!pending || typeof pending.then !== "function") {
    onPlaySuccess(t);
    return;
  }
  void pending.then(
    () => { onPlaySuccess(t); },
    (err: unknown) => { onPlayFailed(t, err); }
  );
}

function unlockFromGesture(ev: Event) {
  if (ev.type === "keydown" && (ev as KeyboardEvent).repeat) return;
  const context = ensureContext();
  if (context) {
    resumeContext(context);
    playSilentUnlock(context);
  }
  if (activeTrack && !musicPaused) tryPlay(activeTrack);
  if (rotorWanted) beginRotor();
}

function armUnlock() {
  if (unlockArmed || typeof window === "undefined") return;
  unlockArmed = true;
  window.addEventListener("pointerdown", unlockFromGesture, true);
  window.addEventListener("touchend", unlockFromGesture, true);
  window.addEventListener("keydown", unlockFromGesture, true);
}

function disarmUnlock() {
  if (!unlockArmed || typeof window === "undefined") return;
  unlockArmed = false;
  window.removeEventListener("pointerdown", unlockFromGesture, true);
  window.removeEventListener("touchend", unlockFromGesture, true);
  window.removeEventListener("keydown", unlockFromGesture, true);
}

export function setMusicForBiome(biomeIdx: number) {
  preloadMusic();
  let target: HTMLAudioElement | null = null;
  try {
    target = elementFor(biomeIdx);
  } catch { target = null; }

  if (activeTrack && activeTrack.key === biomeIdx) {
    if (!musicPaused) fadeVolume(activeTrack.el, desiredMusicVolume());
    return;
  }
  if (!activeTrack && !target) return;

  musicPaused = false;

  if (activeTrack && target && activeTrack.el !== target) {
    // Keep the old stage audible until the new play() actually starts.
    if (outgoingEl && outgoingEl !== activeTrack.el) {
      setVolume(outgoingEl, 0);
      try { outgoingEl.pause(); } catch { /* ignore */ }
    }
    outgoingEl = activeTrack.el;
  }

  if (!target) return;

  // Seeking before metadata throws on several browsers. Skip until readyState >= 1.
  if (target.readyState >= 1) {
    try { target.currentTime = 0; } catch { /* ignore */ }
  }
  const t: Track = { el: target, key: biomeIdx };
  activeTrack = t;
  setVolume(target, 0);
  tryPlay(t);
}

function pauseEl(el: HTMLAudioElement | null | undefined) {
  if (!el) return;
  try { el.pause(); } catch { /* ignore */ }
}

export function pauseMusic() {
  musicPaused = true;
  pauseEl(activeTrack?.el);
  pauseEl(outgoingEl);
  for (const f of fades) pauseEl(f.el);
}

export function resumeMusic() {
  musicPaused = false;
  if (activeTrack) tryPlay(activeTrack);
  if (outgoingEl && outgoingEl !== activeTrack?.el) {
    const pending = outgoingEl.play();
    if (pending && typeof pending.then === "function") {
      void pending.then(() => undefined, () => undefined);
    }
  }
}

export function stopMusic() {
  musicPaused = false;
  clearFades();
  pauseEl(activeTrack?.el);
  if (activeTrack) setVolume(activeTrack.el, 0);
  pauseEl(outgoingEl);
  if (outgoingEl) setVolume(outgoingEl, 0);
  activeTrack = null;
  outgoingEl = null;
}

export function setMusicMuted(m: boolean) {
  musicMuted = m;
  const target = desiredMusicVolume();
  if (activeTrack) setVolume(activeTrack.el, target);
  if (outgoingEl) setVolume(outgoingEl, m ? 0 : outgoingEl.volume);
  clearFades(activeTrack?.el);
}

if (typeof window !== "undefined") {
  subscribeMute((m) => {
    applyRotorGain();
    setMusicMuted(m || muted);
  });
  if (silenced()) setMusicMuted(true);
  armUnlock();
}
