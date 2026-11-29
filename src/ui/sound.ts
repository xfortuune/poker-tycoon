/**
 * Efectos de sonido sintetizados con Web Audio (sin archivos).
 * Se pueden desactivar; la preferencia se guarda en este navegador.
 */
import { create } from 'zustand';

export type Sfx =
  | 'click'
  | 'start'
  | 'win'
  | 'bigwin'
  | 'loss'
  | 'badbeat'
  | 'herocall'
  | 'event'
  | 'achievement'
  | 'buy'
  | 'error'
  | 'live';

const KEY = 'poker-tycoon-sound';

interface SoundSettings {
  enabled: boolean;
  volume: number;
  setEnabled(v: boolean): void;
  setVolume(v: number): void;
}

function load(): { enabled: boolean; volume: number } {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const v = JSON.parse(raw);
      return { enabled: v.enabled !== false, volume: typeof v.volume === 'number' ? v.volume : 0.5 };
    }
  } catch {
    /* sin almacenamiento: valores por defecto */
  }
  return { enabled: true, volume: 0.5 };
}

function persist(v: { enabled: boolean; volume: number }) {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* ignorar */
  }
}

export const useSound = create<SoundSettings>((set, get) => ({
  ...load(),
  setEnabled(enabled) {
    set({ enabled });
    persist({ enabled, volume: get().volume });
    if (enabled) sfx('click');
  },
  setVolume(volume) {
    set({ volume });
    persist({ enabled: get().enabled, volume });
  },
}));

let ctx: AudioContext | null = null;
let master: GainNode | null = null;

function audio(): AudioContext | null {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return null;
  if (!ctx) {
    ctx = new AudioContext();
    master = ctx.createGain();
    master.connect(ctx.destination);
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

interface ToneOpts {
  freq: number;
  to?: number;
  dur: number;
  type?: OscillatorType;
  gain?: number;
  delay?: number;
}

function tone(a: AudioContext, { freq, to, dur, type = 'square', gain = 0.2, delay = 0 }: ToneOpts) {
  const t0 = a.currentTime + delay;
  const osc = a.createOscillator();
  const g = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (to) osc.frequency.exponentialRampToValueAtTime(to, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0);
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(master!);
  osc.start(t0);
  osc.stop(t0 + dur + 0.02);
}

/** Ruido filtrado corto: sonido de fichas */
function chip(a: AudioContext, delay = 0, gain = 0.25) {
  const t0 = a.currentTime + delay;
  const len = Math.floor(a.sampleRate * 0.05);
  const buf = a.createBuffer(1, len, a.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3;
  const src = a.createBufferSource();
  src.buffer = buf;
  const f = a.createBiquadFilter();
  f.type = 'bandpass';
  f.frequency.value = 3200 + Math.random() * 1500;
  f.Q.value = 4;
  const g = a.createGain();
  g.gain.value = gain;
  src.connect(f).connect(g).connect(master!);
  src.start(t0);
}

export function sfx(name: Sfx) {
  const { enabled, volume } = useSound.getState();
  if (!enabled || volume <= 0) return;
  const a = audio();
  if (!a || !master) return;
  master.gain.value = volume * 0.6;
  switch (name) {
    case 'click':
      tone(a, { freq: 660, dur: 0.04, gain: 0.08 });
      break;
    case 'start':
      for (let i = 0; i < 5; i++) chip(a, i * 0.035, 0.12);
      break;
    case 'win':
      chip(a, 0);
      chip(a, 0.07);
      tone(a, { freq: 523, dur: 0.12, gain: 0.12, delay: 0.05 });
      tone(a, { freq: 784, dur: 0.18, gain: 0.12, delay: 0.15 });
      break;
    case 'bigwin':
      for (let i = 0; i < 8; i++) chip(a, i * 0.05);
      [523, 659, 784, 1047].forEach((f, i) => tone(a, { freq: f, dur: 0.16, gain: 0.12, delay: 0.1 + i * 0.1 }));
      break;
    case 'loss':
      tone(a, { freq: 330, to: 196, dur: 0.35, type: 'triangle', gain: 0.18 });
      break;
    case 'badbeat':
      tone(a, { freq: 140, to: 60, dur: 0.4, type: 'sawtooth', gain: 0.16 });
      break;
    case 'herocall':
      tone(a, { freq: 880, dur: 0.08, gain: 0.1 });
      tone(a, { freq: 1175, dur: 0.14, gain: 0.1, delay: 0.08 });
      break;
    case 'event':
      tone(a, { freq: 784, dur: 0.12, type: 'triangle', gain: 0.14 });
      tone(a, { freq: 988, dur: 0.2, type: 'triangle', gain: 0.14, delay: 0.12 });
      break;
    case 'achievement':
      [784, 988, 1175, 1568].forEach((f, i) => tone(a, { freq: f, dur: 0.14, gain: 0.11, delay: i * 0.08 }));
      break;
    case 'buy':
      chip(a, 0, 0.18);
      tone(a, { freq: 1046, dur: 0.1, gain: 0.08, delay: 0.04 });
      break;
    case 'error':
      tone(a, { freq: 200, dur: 0.12, gain: 0.12 });
      tone(a, { freq: 160, dur: 0.16, gain: 0.12, delay: 0.1 });
      break;
    case 'live':
      tone(a, { freq: 440, dur: 0.1, gain: 0.1 });
      tone(a, { freq: 880, dur: 0.18, gain: 0.1, delay: 0.1 });
      break;
  }
}
