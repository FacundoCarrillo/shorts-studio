import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SFX_DIR = path.join(ROOT, 'public', 'sfx');
const MUSIC_DIR = path.join(ROOT, 'public', 'music');
const SAMPLE_RATE = 44100;
const FORCE = process.argv.includes('--force');

fs.mkdirSync(SFX_DIR, { recursive: true });
fs.mkdirSync(MUSIC_DIR, { recursive: true });

function hasUserAsset(dir, baseName) {
  return (
    fs.existsSync(path.join(dir, `${baseName}.wav`)) ||
    fs.existsSync(path.join(dir, `${baseName}.mp3`))
  );
}

function writeStereoWav(filePath, leftFloat, rightFloat) {
  const numSamples = leftFloat.length;
  const dataSize = numSamples * 4;
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(2, 22);
  buffer.writeUInt32LE(SAMPLE_RATE, 24);
  buffer.writeUInt32LE(SAMPLE_RATE * 4, 28);
  buffer.writeUInt16LE(4, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(dataSize, 40);

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    const l = Math.max(-1, Math.min(1, leftFloat[i]));
    const r = Math.max(-1, Math.min(1, rightFloat[i]));
    buffer.writeInt16LE(Math.round(l * 32767), offset);
    buffer.writeInt16LE(Math.round(r * 32767), offset + 2);
    offset += 4;
  }
  fs.writeFileSync(filePath, buffer);
}

let seed = 1337;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return ((seed - 1) / 2147483646) * 2 - 1;
}

function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// ==================== DIEGETIC SFX (public/sfx/) ====================

// 1. money.wav — Cash register "KA-CHING!" + crisp metallic coin shimmer (1.0s)
function generateMoney() {
  const dur = 1.0;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let lpL = 0, lpR = 0;

  const bellPartials = [
    { f: 2093.0, a: 0.48, d: 3.9, pan: -0.18 },
    { f: 4186.0, a: 0.34, d: 5.5, pan: 0.22 },
    { f: 5274.0, a: 0.22, d: 7.2, pan: -0.24 },
    { f: 6271.9, a: 0.16, d: 8.8, pan: 0.26 },
    { f: 7902.1, a: 0.11, d: 11.2, pan: -0.12 },
  ];

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let sL = 0;
    let sR = 0;

    // Mechanical drawer latch + crisp bill snap (0..0.11s)
    if (t < 0.13) {
      const c1 = Math.exp(-t * 145) * Math.sin(2 * Math.PI * (650 + 950 * Math.exp(-t * 60)) * t) * 0.65;
      const dt2 = t - 0.042;
      const c2 = dt2 >= 0 ? Math.exp(-dt2 * 115) * Math.sin(2 * Math.PI * 1240 * dt2) * 0.55 : 0;
      const nL = rand() * Math.exp(-t * 44);
      const nR = rand() * Math.exp(-t * 44);
      lpL += 0.34 * (nL - lpL);
      lpR += 0.34 * (nR - lpR);
      sL += c1 + c2 + lpL * 0.48;
      sR += c1 + c2 + lpR * 0.48;
    }

    // Brass register bell ring (0.085..1.0s)
    const tb = t - 0.085;
    if (tb >= 0) {
      const attack = 1 - Math.exp(-tb * 480);
      const shimmer = 1 + 0.08 * Math.sin(2 * Math.PI * 14 * tb);
      for (const p of bellPartials) {
        const env = attack * Math.exp(-tb * p.d) * p.a * shimmer;
        sL += Math.sin(2 * Math.PI * p.f * tb) * env * (0.76 - p.pan * 0.5);
        sR += Math.sin(2 * Math.PI * (p.f * 1.0028) * tb) * env * (0.76 + p.pan * 0.5);
      }
    }

    // Subtle coin clink tail (0.24s, 0.34s)
    for (const [start, freq, pan] of [[0.24, 4320, -0.3], [0.33, 4950, 0.3]]) {
      const dt = t - start;
      if (dt >= 0 && dt < 0.28) {
        const cEnv = (1 - Math.exp(-dt * 550)) * Math.exp(-dt * 15) * 0.24;
        const cSig = (Math.sin(2 * Math.PI * freq * dt) + 0.5 * Math.sin(2 * Math.PI * freq * 1.42 * dt)) * cEnv;
        sL += cSig * (0.75 - pan * 0.5);
        sR += cSig * (0.75 + pan * 0.5);
      }
    }

    L[i] = Math.tanh(sL * 1.15) * 0.86;
    R[i] = Math.tanh(sR * 1.15) * 0.86;
  }
  writeStereoWav(path.join(SFX_DIR, 'money.wav'), L, R);
}

// 2. tick.wav — Mechanical stopwatch / clock tick-tock (0.65s)
function generateTick() {
  const dur = 0.65;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  const hits = [
    { start: 0.01, f1: 2450, f2: 4100, pan: -0.15, gain: 0.9 }, // TICK
    { start: 0.31, f1: 1920, f2: 3250, pan: 0.15, gain: 0.78 }, // TOCK
  ];

  for (const h of hits) {
    const s0 = Math.floor(h.start * SAMPLE_RATE);
    for (let i = s0; i < n; i++) {
      const dt = (i - s0) / SAMPLE_RATE;
      if (dt > 0.14) break;
      const body = (
        Math.sin(2 * Math.PI * h.f1 * dt) * Math.exp(-dt * 85) * 0.65 +
        Math.sin(2 * Math.PI * h.f2 * dt) * Math.exp(-dt * 130) * 0.45 +
        Math.sin(2 * Math.PI * 520 * dt) * Math.exp(-dt * 65) * 0.3
      );
      const click = rand() * Math.exp(-dt * 320) * 0.55;
      const val = (body + click) * h.gain;
      L[i] += val * (0.78 - h.pan * 0.5);
      R[i] += val * (0.78 + h.pan * 0.5);
    }
  }
  for (let i = 0; i < n; i++) {
    L[i] = Math.tanh(L[i] * 1.2) * 0.85;
    R[i] = Math.tanh(R[i] * 1.2) * 0.85;
  }
  writeStereoWav(path.join(SFX_DIR, 'tick.wav'), L, R);
}

// 3. knock.wav — Urgent 3-hit hollow wooden door knock (0.95s)
function generateKnock() {
  const dur = 0.95;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  const knocks = [
    { start: 0.01, gain: 0.95, pitch: 1.0 },
    { start: 0.21, gain: 0.88, pitch: 1.05 },
    { start: 0.42, gain: 1.0, pitch: 0.96 },
  ];

  for (const k of knocks) {
    const s0 = Math.floor(k.start * SAMPLE_RATE);
    let lp = 0;
    for (let i = s0; i < n; i++) {
      const dt = (i - s0) / SAMPLE_RATE;
      if (dt > 0.28) break;
      // Hollow wooden door modal resonances
      const m1 = Math.sin(2 * Math.PI * (142 * k.pitch) * dt) * Math.exp(-dt * 24) * 0.68;
      const m2 = Math.sin(2 * Math.PI * (278 * k.pitch) * dt) * Math.exp(-dt * 36) * 0.52;
      const m3 = Math.sin(2 * Math.PI * (465 * k.pitch) * dt) * Math.exp(-dt * 54) * 0.3;
      const m4 = Math.sin(2 * Math.PI * (890 * k.pitch) * dt) * Math.exp(-dt * 95) * 0.16;
      const impactNoise = rand() * Math.exp(-dt * 160);
      lp += 0.28 * (impactNoise - lp);
      const sig = (m1 + m2 + m3 + m4 + lp * 0.7) * k.gain;
      // Subtle stereo room width
      L[i] += sig * 0.95;
      R[i] += sig * 0.92;
      if (i + 18 < n) R[i + 18] += sig * 0.12;
    }
  }
  for (let i = 0; i < n; i++) {
    L[i] = Math.tanh(L[i] * 1.15) * 0.88;
    R[i] = Math.tanh(R[i] * 1.15) * 0.88;
  }
  writeStereoWav(path.join(SFX_DIR, 'knock.wav'), L, R);
}

// 4. gasp.wav — Dramatic breathy shock inhale (0.68s)
function generateGasp() {
  const dur = 0.68;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  // Two resonant formant bandpass filters (vocal tract breath inhale)
  let bp1a = 0, bp1b = 0;
  let bp2a = 0, bp2b = 0;

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const u = t / dur;
    // Fast inhale ramp then sharp glottal stop around 0.52s
    const env = u < 0.74
      ? Math.pow(Math.sin((u / 0.74) * Math.PI * 0.88), 1.35)
      : Math.exp(-(u - 0.74) * 26);

    const w = rand();
    const c1 = 0.08 + 0.12 * u; // Rising breath formant ~700-1800Hz
    const c2 = 0.24 + 0.14 * u; // High airy hiss formant ~2400-3800Hz

    bp1a += c1 * (w - bp1a);
    bp1b += c1 * (bp1a - bp1b);
    bp2a += c2 * (w - bp2a);
    bp2b += c2 * (bp2a - bp2b);

    const breath = ((bp1a - bp1b) * 2.8 + (bp2a - bp2b) * 1.6) * env;
    // Slight vocal cord intake resonance
    const vocal = Math.sin(2 * Math.PI * (340 + 180 * u) * t) * env * 0.07;

    L[i] = Math.tanh((breath + vocal) * 1.3) * 0.78;
    R[i] = Math.tanh((breath * 0.96 + vocal) * 1.3) * 0.78;
  }
  writeStereoWav(path.join(SFX_DIR, 'gasp.wav'), L, R);
}

// 5. heartbeat.wav — Organic deep lub-dub double heartbeat (1.35s)
function generateHeartbeat() {
  const dur = 1.35;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  const beats = [
    { start: 0.03, f0: 66, fEnd: 34, gain: 0.92 }, // lub 1
    { start: 0.23, f0: 82, fEnd: 42, gain: 0.70 }, // dub 1
    { start: 0.74, f0: 66, fEnd: 34, gain: 0.96 }, // lub 2
    { start: 0.94, f0: 82, fEnd: 42, gain: 0.74 }, // dub 2
  ];

  for (const b of beats) {
    let phase = 0;
    const s0 = Math.floor(b.start * SAMPLE_RATE);
    for (let i = s0; i < n; i++) {
      const dt = (i - s0) / SAMPLE_RATE;
      if (dt > 0.34) break;
      const freq = b.fEnd + (b.f0 - b.fEnd) * Math.exp(-dt * 24);
      phase += (2 * Math.PI * freq) / SAMPLE_RATE;
      const env = (1 - Math.exp(-dt * 120)) * Math.exp(-dt * 13);
      const val = (Math.sin(phase) * 0.85 + Math.sin(phase * 2) * 0.22) * env * b.gain;
      L[i] += val;
      R[i] += val;
    }
  }
  for (let i = 0; i < n; i++) {
    L[i] = Math.tanh(L[i] * 1.15) * 0.86;
    R[i] = Math.tanh(R[i] * 1.15) * 0.86;
  }
  writeStereoWav(path.join(SFX_DIR, 'heartbeat.wav'), L, R);
}

// 6. whoosh.wav — Fast stereo cinematic air transition swoosh (0.38s)
function generateWhoosh() {
  const dur = 0.38;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let bp1L = 0, bp2L = 0, bp1R = 0, bp2R = 0;

  for (let i = 0; i < n; i++) {
    const u = i / n;
    const env = Math.sin(Math.PI * Math.pow(u, 0.72)) ** 1.75;
    const cutoff = 0.035 + 0.28 * Math.sin(Math.PI * u);
    const wL = rand();
    const wR = rand();

    bp1L += cutoff * (wL - bp1L);
    bp2L += cutoff * (bp1L - bp2L);
    bp1R += cutoff * (wR - bp1R);
    bp2R += cutoff * (bp1R - bp2R);

    const sigL = (bp1L - bp2L) * env * (0.7 + 0.3 * (1 - u)) * 2.4;
    const sigR = (bp1R - bp2R) * env * (0.7 + 0.3 * u) * 2.4;
    L[i] = Math.tanh(sigL) * 0.66;
    R[i] = Math.tanh(sigR) * 0.66;
  }
  writeStereoWav(path.join(SFX_DIR, 'whoosh.wav'), L, R);
}

// 7. boom.wav — Deep cinematic plot-twist impact boom (1.65s)
function generateBoom() {
  const dur = 1.65;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let phase = 0;
  let lpL = 0, lpR = 0;

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const freq = 30 + 108 * Math.exp(-t * 14);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const sub = Math.sin(phase) * Math.exp(-t * 2.5);
    const punch = Math.sin(phase * 2) * Math.exp(-t * 11) * 0.5;
    const metal = (Math.sin(2 * Math.PI * 196 * t) + 0.5 * Math.sin(2 * Math.PI * 293.66 * t)) * Math.exp(-t * 4.8) * 0.14;

    const nL = rand() * Math.exp(-t * 15);
    const nR = rand() * Math.exp(-t * 15);
    lpL += 0.16 * (nL - lpL);
    lpR += 0.16 * (nR - lpR);

    L[i] = Math.tanh((sub + punch + metal + lpL * 0.72) * 1.4) * 0.88;
    R[i] = Math.tanh((sub + punch + metal + lpR * 0.72) * 1.4) * 0.88;
  }
  writeStereoWav(path.join(SFX_DIR, 'boom.wav'), L, R);
}

// 8. phone.wav — Vintage red security phone eerie double-ring (1.4s)
function generatePhoneRing() {
  const dur = 1.4;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const inBurst1 = t >= 0.02 && t <= 0.56;
    const inBurst2 = t >= 0.72 && t <= 1.28;
    if (!inBurst1 && !inBurst2) continue;
    const bt = inBurst1 ? t - 0.02 : t - 0.72;
    const gate = Math.min(1, bt * 45) * Math.min(1, (0.55 - bt) * 35);
    const tremolo = 0.5 + 0.5 * Math.sin(2 * Math.PI * 22 * bt); // classic mechanical bell clapper!
    const bell = (
      Math.sin(2 * Math.PI * 1180 * t) * 0.42 +
      Math.sin(2 * Math.PI * 1520 * t) * 0.36 +
      Math.sin(2 * Math.PI * 2640 * t) * 0.24 +
      Math.sin(2 * Math.PI * 3410 * t) * 0.16
    ) * tremolo * Math.max(0, gate);
    L[i] = Math.tanh(bell * 1.15) * 0.82;
    R[i] = Math.tanh(bell * 1.12) * 0.82;
  }
  writeStereoWav(path.join(SFX_DIR, 'phone.wav'), L, R);
}

// 9. alarm.wav — Crisp vital-sign / emergency simulation double alert beep (0.72s)
function generateAlarm() {
  const dur = 0.72;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  const pulses = [
    { start: 0.02, end: 0.19, f: 1180 },
    { start: 0.28, end: 0.48, f: 1480 },
  ];

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    let sig = 0;
    for (const p of pulses) {
      if (t >= p.start && t <= p.end) {
        const dt = t - p.start;
        const gate = Math.min(1, dt * 160) * Math.min(1, (p.end - t) * 120);
        sig += (Math.sin(2 * Math.PI * p.f * t) * 0.72 + Math.sin(2 * Math.PI * p.f * 2 * t) * 0.24) * gate;
      }
    }
    L[i] = Math.tanh(sig * 1.1) * 0.75;
    R[i] = Math.tanh(sig * 1.1) * 0.75;
  }
  writeStereoWav(path.join(SFX_DIR, 'alarm.wav'), L, R);
}

// ==================== 3-ACT BACKGROUND MUSIC (public/music/) ====================

// 1. curious.wav — Playful sneaky pizzicato / marimba curiosity groove (48s, 116 BPM)
function generateCuriousMusic(durationSec = 48) {
  const n = Math.floor(SAMPLE_RATE * durationSec);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  const bpm = 116;
  const stepDur = (60 / bpm) / 4; // 16th note
  const barDur = stepDur * 16;

  // Sneaky Cm -> Ab -> Fm -> G7 pizzicato progression
  const bassMidi = [48, 44, 41, 43];
  const pizzNotes = [
    [60, 0, 63, 0, 67, 0, 72, 67, 63, 0, 67, 0, 70, 0, 67, 0],
    [56, 0, 60, 0, 63, 0, 68, 63, 60, 0, 63, 0, 67, 0, 63, 0],
    [53, 0, 56, 0, 60, 0, 65, 60, 56, 0, 60, 0, 63, 0, 60, 0],
    [55, 0, 59, 0, 62, 0, 67, 62, 59, 0, 65, 0, 62, 0, 59, 0],
  ];

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const barIdx = Math.floor(t / barDur);
    const progIdx = barIdx % 4;
    const stepInBar = Math.floor((t % barDur) / stepDur);
    const stepT = t % stepDur;

    // Bouncy staccato bass on quarter notes
    const qT = t % (stepDur * 4);
    const bFreq = midiToHz(bassMidi[progIdx] - 12);
    const bassEnv = (1 - Math.exp(-qT * 90)) * Math.exp(-qT * 7.5);
    const bass = (Math.sin(2 * Math.PI * bFreq * qT) * 0.8 + Math.sin(2 * Math.PI * bFreq * 2 * qT) * 0.25) * bassEnv * 0.34;

    // Playful marimba/pizzicato pluck
    const note = pizzNotes[progIdx][stepInBar];
    let pluck = 0;
    if (note > 0) {
      const f = midiToHz(note);
      const env = (1 - Math.exp(-stepT * 220)) * Math.exp(-stepT * 14);
      pluck = (Math.sin(2 * Math.PI * f * stepT) * 0.78 + Math.sin(2 * Math.PI * f * 4 * stepT) * Math.exp(-stepT * 40) * 0.22) * env * 0.32;
    }

    // Light brushed shaker on offbeats
    const shaker = stepInBar % 2 === 1 ? rand() * Math.exp(-stepT * 90) * 0.035 : 0;

    // Warm soft pad
    const padF = midiToHz(bassMidi[progIdx]);
    const pad = Math.sin(2 * Math.PI * padF * t) * 0.08 + Math.sin(2 * Math.PI * padF * 1.5 * t) * 0.05;

    const pan = 0.5 + 0.3 * Math.sin(stepInBar * 1.1);
    L[i] = bass + pluck * (1 - pan * 0.45) + pad + shaker;
    R[i] = bass + pluck * (0.55 + pan * 0.45) + pad + shaker * 0.8;
  }

  for (let i = 0; i < n; i++) {
    L[i] = Math.tanh(L[i] * 0.95) * 0.78;
    R[i] = Math.tanh(R[i] * 0.95) * 0.78;
  }
  writeStereoWav(path.join(MUSIC_DIR, 'curious.wav'), L, R);
}

// 2. tension.wav — Dark pulsing suspense + clockwork ticks + eerie pad (48s, 126 BPM)
function generateTensionMusic(durationSec = 48) {
  const n = Math.floor(SAMPLE_RATE * durationSec);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  const bpm = 126;
  const stepDur = (60 / bpm) / 4;
  const barDur = stepDur * 16;

  const bassMidi = [38, 34, 31, 33]; // D2, Bb1, G1, A1
  const arpPatterns = [
    [62, 65, 69, 74, 72, 69, 65, 69, 62, 65, 69, 76, 74, 69, 65, 64],
    [58, 62, 65, 70, 69, 65, 62, 65, 58, 62, 65, 72, 70, 65, 62, 60],
    [55, 58, 62, 67, 65, 62, 58, 62, 55, 58, 62, 70, 69, 62, 58, 57],
    [57, 61, 64, 69, 70, 69, 64, 61, 57, 62, 64, 73, 74, 69, 64, 61],
  ];

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const barIdx = Math.floor(t / barDur);
    const progIdx = barIdx % 4;
    const stepInBar = Math.floor((t % barDur) / stepDur);
    const stepT = t % stepDur;

    // Deep pulsing 8th sub-bass
    const eighthT = t % (stepDur * 2);
    const bFreq = midiToHz(bassMidi[progIdx]);
    const bassEnv = (1 - Math.exp(-eighthT * 80)) * Math.exp(-eighthT * 5.8);
    const bass = (Math.sin(2 * Math.PI * bFreq * t) * 0.78 + Math.sin(2 * Math.PI * bFreq * 2 * t) * 0.28) * bassEnv * 0.38;

    // Tense muted synth ostinato
    const aFreq = midiToHz(arpPatterns[progIdx][stepInBar]);
    const arpEnv = (1 - Math.exp(-stepT * 130)) * Math.exp(-stepT * 10.5);
    const arp = (Math.sin(2 * Math.PI * aFreq * stepT) + 0.35 * Math.sin(2 * Math.PI * aFreq * 2 * stepT)) * arpEnv * 0.22;

    // Eerie detuned suspense strings drone
    const padL = (Math.sin(2 * Math.PI * 146.83 * t) * 0.32 + Math.sin(2 * Math.PI * 220.4 * t) * 0.22 + Math.sin(2 * Math.PI * 466.16 * t + Math.sin(t * 2.1)) * 0.12) * 0.2;
    const padR = (Math.sin(2 * Math.PI * 147.05 * t) * 0.32 + Math.sin(2 * Math.PI * 219.6 * t) * 0.22 + Math.sin(2 * Math.PI * 466.5 * t + Math.cos(t * 1.9)) * 0.12) * 0.2;

    // Clockwork ticking percussion
    const tickEnv = Math.exp(-stepT * (stepInBar % 4 === 0 ? 55 : 105));
    const tick = rand() * tickEnv * (stepInBar % 2 === 0 ? 0.065 : 0.03);

    const pan = 0.5 + 0.32 * Math.sin(stepInBar * 0.85);
    L[i] = bass + arp * (1 - pan * 0.5) + padL + tick;
    R[i] = bass + arp * (0.5 + pan * 0.5) + padR + tick;
  }

  const delaySamples = Math.floor(stepDur * 3 * SAMPLE_RATE);
  for (let i = delaySamples; i < n; i++) {
    L[i] += R[i - delaySamples] * 0.22;
    R[i] += L[i - delaySamples] * 0.22;
  }
  for (let i = 0; i < n; i++) {
    L[i] = Math.tanh(L[i] * 0.95) * 0.8;
    R[i] = Math.tanh(R[i] * 0.95) * 0.8;
  }
  writeStereoWav(path.join(MUSIC_DIR, 'tension.wav'), L, R);
}

// 3. twist.wav — Urgent climactic thriller theme for climax & plot twist (48s, 136 BPM)
function generateTwistMusic(durationSec = 48) {
  const n = Math.floor(SAMPLE_RATE * durationSec);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  const bpm = 136;
  const stepDur = (60 / bpm) / 4;
  const barDur = stepDur * 16;

  // Dramatic Phrygian/minor progression: Dm -> Eb -> Gm -> A7
  const bassMidi = [38, 39, 31, 33];
  const stabs = [
    [62, 65, 69], // Dm
    [63, 67, 70], // Eb (Phrygian drama!)
    [67, 70, 74], // Gm
    [64, 69, 73], // A7
  ];

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const barIdx = Math.floor(t / barDur);
    const progIdx = barIdx % 4;
    const stepInBar = Math.floor((t % barDur) / stepDur);
    const stepT = t % stepDur;

    // Driving 16th-note urgent thriller bass
    const bFreq = midiToHz(bassMidi[progIdx]);
    const bassEnv = (1 - Math.exp(-stepT * 110)) * Math.exp(-stepT * 9.0);
    const accent = stepInBar % 4 === 0 ? 1.25 : 0.85;
    const bass = (Math.sin(2 * Math.PI * bFreq * t) * 0.72 + Math.sin(2 * Math.PI * bFreq * 2 * t) * 0.35 + Math.sin(2 * Math.PI * bFreq * 3 * t) * 0.14) * bassEnv * 0.38 * accent;

    // Dramatic rhythmic string stabs on steps 0, 3, 6, 8, 11, 14
    let stab = 0;
    if ([0, 3, 6, 8, 11, 14].includes(stepInBar)) {
      const sEnv = (1 - Math.exp(-stepT * 150)) * Math.exp(-stepT * 11);
      for (const m of stabs[progIdx]) {
        const f = midiToHz(m);
        stab += (Math.sin(2 * Math.PI * f * stepT) + 0.45 * Math.sin(2 * Math.PI * f * 2 * stepT)) * sEnv * 0.11;
      }
    }

    // High suspense tremolo string pedal (D5 / A5)
    const trem = 0.75 + 0.25 * Math.sin(2 * Math.PI * 11 * t);
    const highL = (Math.sin(2 * Math.PI * 587.33 * t) * 0.08 + Math.sin(2 * Math.PI * 880.5 * t) * 0.05) * trem;
    const highR = (Math.sin(2 * Math.PI * 588.1 * t) * 0.08 + Math.sin(2 * Math.PI * 879.5 * t) * 0.05) * trem;

    // Tight urgent percussive pulse
    const hit = stepInBar % 4 === 0
      ? Math.sin(2 * Math.PI * (48 + 75 * Math.exp(-stepT * 45)) * stepT) * Math.exp(-stepT * 24) * 0.32
      : rand() * Math.exp(-stepT * 110) * 0.06;

    L[i] = bass + stab * 1.05 + highL + hit;
    R[i] = bass + stab * 0.95 + highR + hit;
  }

  for (let i = 0; i < n; i++) {
    L[i] = Math.tanh(L[i] * 1.02) * 0.82;
    R[i] = Math.tanh(R[i] * 1.02) * 0.82;
  }
  writeStereoWav(path.join(MUSIC_DIR, 'twist.wav'), L, R);
}

// 4. roblox-upbeat.wav — Playful 124 BPM gaming/Roblox marimba + bouncy bass + crisp groove (15.48s loop)
function generateRobloxUpbeatMusic() {
  const bpm = 124;
  const beatSec = 60 / bpm;
  const totalBeats = 32;
  const dur = totalBeats * beatSec;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  // Bright C major / A minor playful arcade chord roots & marimba melody
  const bassNotes = [48, 48, 55, 55, 57, 57, 53, 55]; // C3, G3, A3, F3-G3
  const melody = [
    72, 76, 79, 76, 84, 79, 76, 74,
    72, 74, 76, 79, 81, 79, 76, 74,
    72, 76, 79, 84, 83, 79, 76, 72,
    74, 77, 81, 79, 76, 74, 72, 74,
  ];
  const chords = [
    [60, 64, 67],
    [55, 59, 62],
    [57, 60, 64],
    [53, 57, 60],
  ];

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const stepPos = t / (beatSec / 2); // 8th notes
    const stepIdx = Math.floor(stepPos);
    const stepT = (stepPos - stepIdx) * (beatSec / 2);

    const barIdx = Math.floor(t / (beatSec * 4));
    const chord = chords[barIdx % chords.length];

    // Bouncy square-sine gaming bass on 8th notes
    const bMidi = bassNotes[Math.floor(stepIdx / 4) % bassNotes.length];
    const bHz = midiToHz(bMidi);
    const bEnv = Math.exp(-stepT * 9.5) * (stepIdx % 2 === 0 ? 0.34 : 0.16);
    const bass = (Math.sin(2 * Math.PI * bHz * t) + 0.25 * Math.sin(4 * Math.PI * bHz * t)) * bEnv;

    // Bright wooden marimba pluck melody
    const mMidi = melody[stepIdx % melody.length];
    const mHz = midiToHz(mMidi);
    const mEnv = (1 - Math.exp(-stepT * 280)) * Math.exp(-stepT * 13) * 0.26;
    const marimba = (Math.sin(2 * Math.PI * mHz * stepT) + 0.3 * Math.sin(2 * Math.PI * mHz * 4 * stepT) * Math.exp(-stepT * 35)) * mEnv;

    // Warm staccato synth chords on off-beats
    const beatPos = t / beatSec;
    const beatIdx = Math.floor(beatPos);
    const beatT = (beatPos - beatIdx) * beatSec;
    const cEnv = Math.exp(-beatT * 7.5) * (beatIdx % 2 === 1 ? 0.14 : 0.06);
    let padL = 0;
    let padR = 0;
    for (let k = 0; k < chord.length; k++) {
      const f = midiToHz(chord[k]);
      padL += Math.sin(2 * Math.PI * f * t) * cEnv * (k === 0 ? 0.9 : 0.7);
      padR += Math.sin(2 * Math.PI * f * 1.002 * t) * cEnv * (k === 2 ? 0.9 : 0.7);
    }

    // Crisp gaming kick + snappy hat
    const kick = beatIdx % 2 === 0
      ? Math.sin(2 * Math.PI * (55 + 110 * Math.exp(-beatT * 48)) * beatT) * Math.exp(-beatT * 22) * 0.30
      : 0;
    const hat = rand() * Math.exp(-stepT * 85) * (stepIdx % 2 === 1 ? 0.08 : 0.03);

    L[i] = Math.tanh((bass + marimba * 1.08 + padL + kick + hat) * 1.05) * 0.84;
    R[i] = Math.tanh((bass + marimba * 0.92 + padR + kick + hat) * 1.05) * 0.84;
  }
  writeStereoWav(path.join(MUSIC_DIR, 'roblox-upbeat.wav'), L, R);
}

// 5. sabiasque-chill.wav — Cheerful ironic Wii/elevator/bossa electric piano loop (18.1s)
function generateSabiasQueChillMusic() {
  const bpm = 106;
  const beatSec = 60 / bpm;
  const totalBeats = 32;
  const dur = totalBeats * beatSec;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  // Classic sunny bossa/Wii major-7th progression: Fmaj7 -> G7 -> Em7 -> Am7
  const chords = [
    [53, 57, 60, 64],
    [55, 59, 62, 65],
    [52, 55, 59, 62],
    [57, 60, 64, 67],
  ];
  const melody = [72, 76, 79, 77, 74, 71, 74, 76, 71, 74, 76, 72, 69, 72, 76, 74];

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const beatPos = t / beatSec;
    const beatIdx = Math.floor(beatPos);
    const beatT = (beatPos - beatIdx) * beatSec;
    const barIdx = Math.floor(beatIdx / 4);
    const chord = chords[barIdx % chords.length];

    // Bossa bass pulse (beat 1 & syncopated 2.5)
    const rootHz = midiToHz(chord[0] - 12);
    const bHit = (beatIdx % 4 === 0 || beatIdx % 4 === 2) ? Math.exp(-beatT * 6.5) * 0.30 : 0.06 * Math.exp(-beatT * 10);
    const bass = Math.sin(2 * Math.PI * rootHz * t) * bHit;

    // Electric Rhodes-style bell chords
    const syncBeat = (beatIdx % 4 === 0 || beatIdx % 4 === 1 || beatIdx % 4 === 3);
    const epEnv = syncBeat ? (1 - Math.exp(-beatT * 220)) * Math.exp(-beatT * 5.2) * 0.14 : 0.04;
    let epL = 0;
    let epR = 0;
    for (let k = 0; k < chord.length; k++) {
      const f = midiToHz(chord[k]);
      const tone = Math.sin(2 * Math.PI * f * t) + 0.18 * Math.sin(2 * Math.PI * f * 2 * t) * Math.exp(-beatT * 12);
      epL += tone * epEnv * (k % 2 === 0 ? 1.05 : 0.75);
      epR += tone * epEnv * (k % 2 === 1 ? 1.05 : 0.75);
    }

    // Playful glockenspiel/flute top line on half-beats
    const mStep = Math.floor(beatPos * 2);
    const mT = (beatPos * 2 - mStep) * (beatSec / 2);
    const mHz = midiToHz(melody[mStep % melody.length]);
    const mEnv = (mStep % 3 !== 2) ? (1 - Math.exp(-mT * 260)) * Math.exp(-mT * 10) * 0.15 : 0;
    const lead = Math.sin(2 * Math.PI * mHz * mT) * mEnv;

    // Soft bossa shaker
    const shaker = rand() * Math.exp(-mT * 55) * 0.045;

    L[i] = Math.tanh((bass + epL + lead * 0.9 + shaker) * 1.05) * 0.84;
    R[i] = Math.tanh((bass + epR + lead * 1.1 + shaker) * 1.05) * 0.84;
  }
  writeStereoWav(path.join(MUSIC_DIR, 'sabiasque-chill.wav'), L, R);
}

const SFX_TASKS = [
  ['money', generateMoney],
  ['tick', generateTick],
  ['knock', generateKnock],
  ['gasp', generateGasp],
  ['heartbeat', generateHeartbeat],
  ['whoosh', generateWhoosh],
  ['boom', generateBoom],
  ['phone', generatePhoneRing],
  ['alarm', generateAlarm],
];

const MUSIC_TASKS = [
  ['curious', generateCuriousMusic],
  ['tension', generateTensionMusic],
  ['twist', generateTwistMusic],
  ['roblox-upbeat', generateRobloxUpbeatMusic],
  ['sabiasque-chill', generateSabiasQueChillMusic],
];

console.log('Checking diegetic SFX (public/sfx/) & 3-mood music (public/music/)...');
let generated = 0;
let preserved = 0;

for (const [name, fn] of SFX_TASKS) {
  if (!FORCE && hasUserAsset(SFX_DIR, name)) {
    preserved++;
  } else {
    fn();
    generated++;
  }
}

for (const [name, fn] of MUSIC_TASKS) {
  if (!FORCE && hasUserAsset(MUSIC_DIR, name)) {
    preserved++;
  } else {
    fn();
    generated++;
  }
}

console.log(`Audio assets ready! Generated ${generated} procedural fallback(s), preserved ${preserved} existing asset(s).`);
