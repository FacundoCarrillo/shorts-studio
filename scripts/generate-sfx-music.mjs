import fs from 'node:fs';
import path from 'node:path';

const SAMPLE_RATE = 44100;
const OUT_DIR = path.resolve(import.meta.dirname, '..', 'public', 'audio');
fs.mkdirSync(OUT_DIR, { recursive: true });

function writeStereoWav(filePath, leftFloat, rightFloat) {
  const numSamples = leftFloat.length;
  const dataSize = numSamples * 4; // 2 channels * 2 bytes
  const buffer = Buffer.alloc(44 + dataSize);

  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + dataSize, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16); // PCM
  buffer.writeUInt16LE(1, 20);  // Linear PCM
  buffer.writeUInt16LE(2, 22);  // Stereo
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

// Seeded deterministic PRNG for clean repeatable noise
let seed = 1337;
function rand() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646 * 2 - 1;
}

// 1. Deep Cinematic Impact Boom (1.4s)
function generateImpact() {
  const dur = 1.4;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let phase = 0;
  let lpL = 0, lpR = 0;

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    // Pitch drop from 135Hz -> 34Hz
    const freq = 34 + 101 * Math.exp(-t * 14);
    phase += (2 * Math.PI * freq) / SAMPLE_RATE;
    const sub = Math.sin(phase) * Math.exp(-t * 3.2);
    const punch = Math.sin(phase * 2) * Math.exp(-t * 12) * 0.45;

    // Filtered noise transient burst
    const nL = rand() * Math.exp(-t * 18);
    const nR = rand() * Math.exp(-t * 18);
    lpL += 0.18 * (nL - lpL);
    lpR += 0.18 * (nR - lpR);

    L[i] = Math.tanh((sub + punch + lpL * 0.7) * 1.35) * 0.85;
    R[i] = Math.tanh((sub + punch + lpR * 0.7) * 1.35) * 0.85;
  }
  writeStereoWav(path.join(OUT_DIR, 'sfx-impact.wav'), L, R);
}

// 2. Fast Stereo Whoosh for 2-3s cuts (0.42s)
function generateWhoosh() {
  const dur = 0.42;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let bp1L = 0, bp2L = 0, bp1R = 0, bp2R = 0;

  for (let i = 0; i < n; i++) {
    const u = i / n;
    const env = Math.sin(Math.PI * Math.pow(u, 0.75)) ** 1.8;
    const cutoff = 0.03 + 0.28 * Math.sin(Math.PI * u);
    const pan = u; // sweep left-to-right slightly
    const wL = rand();
    const wR = rand();

    bp1L += cutoff * (wL - bp1L);
    bp2L += cutoff * (bp1L - bp2L);
    bp1R += cutoff * (wR - bp1R);
    bp2R += cutoff * (bp1R - bp2R);

    const sigL = (bp1L - bp2L) * env * (0.7 + 0.3 * (1 - pan)) * 2.4;
    const sigR = (bp1R - bp2R) * env * (0.7 + 0.3 * pan) * 2.4;
    L[i] = Math.tanh(sigL) * 0.65;
    R[i] = Math.tanh(sigR) * 0.65;
  }
  writeStereoWav(path.join(OUT_DIR, 'sfx-whoosh.wav'), L, R);
}

// 3. Triple Heartbeat Pulse for Octopus Scene (1.5s)
function generateHeartbeat() {
  const dur = 1.5;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const beats = [0.05, 0.32, 0.78]; // 3 distinct heart pulses!

  for (const bStart of beats) {
    let phase = 0;
    for (let i = Math.floor(bStart * SAMPLE_RATE); i < n; i++) {
      const dt = (i / SAMPLE_RATE) - bStart;
      if (dt > 0.35) break;
      const freq = 42 + 48 * Math.exp(-dt * 22);
      phase += (2 * Math.PI * freq) / SAMPLE_RATE;
      const amp = Math.sin(phase) * Math.exp(-dt * 11) * 0.8;
      L[i] += amp;
      R[i] += amp;
    }
  }
  writeStereoWav(path.join(OUT_DIR, 'sfx-heartbeat.wav'), L, R);
}

// 4. Magical Time-Reversal Shimmer for Immortal Jellyfish & Golden Honey (1.3s)
function generateShimmer() {
  const dur = 1.3;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  const freqs = [587.33, 880.0, 1174.66, 1396.91, 1760.0, 2349.32]; // D minor9 crystalline chord

  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const u = t / dur;
    const env = Math.sin(Math.PI * Math.pow(u, 0.55)) * Math.exp(-t * 1.4);
    let sL = 0, sR = 0;
    for (let k = 0; k < freqs.length; k++) {
      const f = freqs[k] * (1 + 0.004 * Math.sin(t * 7 + k));
      const delay = k * 0.055;
      if (t >= delay) {
        const dt = t - delay;
        const noteEnv = Math.exp(-dt * 2.6) * (1 - Math.exp(-dt * 35));
        const val = Math.sin(2 * Math.PI * f * dt) * noteEnv;
        sL += val * (k % 2 === 0 ? 0.8 : 0.45);
        sR += val * (k % 2 === 1 ? 0.8 : 0.45);
      }
    }
    L[i] = Math.tanh(sL * env * 0.55);
    R[i] = Math.tanh(sR * env * 0.55);
  }
  writeStereoWav(path.join(OUT_DIR, 'sfx-shimmer.wav'), L, R);
}

// 5. Crisp UI Pop/Bell for "SEGUINOS" CTA Button (0.45s)
function generatePop() {
  const dur = 0.45;
  const n = Math.floor(SAMPLE_RATE * dur);
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  let p1 = 0, p2 = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const f1 = 520 + 480 * (1 - Math.exp(-t * 45));
    const f2 = 1046.5;
    p1 += (2 * Math.PI * f1) / SAMPLE_RATE;
    p2 += (2 * Math.PI * f2) / SAMPLE_RATE;
    const click = Math.sin(p1) * Math.exp(-t * 24) * 0.65;
    const bell = Math.sin(p2) * Math.exp(-t * 9) * 0.45;
    L[i] = click + bell;
    R[i] = click + bell;
  }
  writeStereoWav(path.join(OUT_DIR, 'sfx-pop.wav'), L, R);
}

// 6. Dark, Mysterious & Rising Documentary Background Music (68s, D minor, 124 BPM)
function midiToHz(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function generateMysteryMusic(durationSec = 68) {
  const n = Math.floor(SAMPLE_RATE * durationSec);
  const L = new Float32Array(n);
  const R = new Float32Array(n);

  const bpm = 124;
  const stepDur = (60 / bpm) / 4; // 16th note (~0.121s)
  const barDur = stepDur * 16;    // ~1.935s per bar

  // 4-bar mysterious D-minor chord progression: Dm -> Bbmaj7 -> Gm -> Asus4/A7
  const bassMidi = [38, 34, 31, 33]; // D2, Bb1, G1, A1
  const arpPatterns = [
    [62, 65, 69, 74, 72, 69, 65, 69, 62, 65, 69, 76, 74, 69, 65, 64], // Dm9
    [58, 62, 65, 70, 69, 65, 62, 65, 58, 62, 65, 72, 70, 65, 62, 60], // Bbmaj9
    [55, 58, 62, 67, 65, 62, 58, 62, 55, 58, 62, 70, 69, 62, 58, 57], // Gm9
    [57, 61, 64, 69, 70, 69, 64, 61, 57, 62, 64, 73, 74, 69, 64, 61], // A7b9 (mysterious tension!)
  ];

  // Pre-render into stereo buffers with stereo delay for wide cinematic space
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE;
    const progress = Math.min(1, t / 58); // Intensity builds steadily across 0..58s!
    const barIdx = Math.floor(t / barDur);
    const progIdx = barIdx % 4;
    const stepInBar = Math.floor((t % barDur) / stepDur);
    const stepT = (t % stepDur);

    // 1. Deep pulsing sub-bass (8th notes)
    const eighthT = t % (stepDur * 2);
    const bFreq = midiToHz(bassMidi[progIdx]);
    const bassEnv = (1 - Math.exp(-eighthT * 70)) * Math.exp(-eighthT * 5.2);
    const bassSig = (Math.sin(2 * Math.PI * bFreq * t) * 0.75 +
                     Math.sin(2 * Math.PI * bFreq * 2 * t) * 0.25 * (0.4 + 0.6 * progress)) * bassEnv * 0.36;

    // 2. Mysterious plucked synth arpeggio (16th notes, brighter as tension rises!)
    const arpNote = arpPatterns[progIdx][stepInBar];
    const aFreq = midiToHz(arpNote);
    const arpEnv = (1 - Math.exp(-stepT * 120)) * Math.exp(-stepT * (9.5 - 3.5 * progress));
    const harmonicMix = 0.15 + 0.45 * progress; // Opens filter gradually over the Short!
    const arpRaw = (Math.sin(2 * Math.PI * aFreq * stepT) +
                    harmonicMix * Math.sin(2 * Math.PI * aFreq * 2 * stepT) +
                    (harmonicMix * 0.4) * Math.sin(2 * Math.PI * aFreq * 3 * stepT)) * arpEnv * 0.22;

    // 3. Dark atmospheric pad drone (D3 + A3 + F4 subtle detuned)
    const padEnv = Math.min(1, t / 2.0);
    const padL = (Math.sin(2 * Math.PI * 146.83 * t) * 0.35 +
                  Math.sin(2 * Math.PI * 220.2 * t) * 0.25 +
                  Math.sin(2 * Math.PI * 349.23 * t + Math.sin(t * 1.3)) * 0.18 * progress) * padEnv * 0.16;
    const padR = (Math.sin(2 * Math.PI * 146.95 * t) * 0.35 +
                  Math.sin(2 * Math.PI * 219.8 * t) * 0.25 +
                  Math.sin(2 * Math.PI * 349.55 * t + Math.cos(t * 1.1)) * 0.18 * progress) * padEnv * 0.16;

    // 4. Subtle ticking clock / hi-hat pulse starting after 3s (adds documentary urgency!)
    let tick = 0;
    if (t > 3.0) {
      const tickEnv = Math.exp(-stepT * (stepInBar % 4 === 0 ? 55 : 95));
      tick = rand() * tickEnv * (stepInBar % 2 === 0 ? 0.055 : 0.025) * (0.5 + 0.5 * progress);
    }

    const panArp = 0.5 + 0.32 * Math.sin(stepInBar * 0.9);
    L[i] = bassSig + arpRaw * (1 - panArp * 0.5) + padL + tick;
    R[i] = bassSig + arpRaw * (0.5 + panArp * 0.5) + padR + tick;
  }

  // Apply stereo dotted-8th echo on the arpeggio space for lush cinematic depth
  const delaySamples = Math.floor(stepDur * 3 * SAMPLE_RATE);
  for (let i = delaySamples; i < n; i++) {
    L[i] += R[i - delaySamples] * 0.22;
    R[i] += L[i - delaySamples] * 0.22;
  }

  // Normalize gently so peak is around 0.75
  for (let i = 0; i < n; i++) {
    L[i] = Math.tanh(L[i] * 0.95) * 0.8;
    R[i] = Math.tanh(R[i] * 0.95) * 0.8;
  }

  writeStereoWav(path.join(OUT_DIR, 'music-mystery.wav'), L, R);
}

console.log('Generating SFX & Mystery Soundtrack...');
generateImpact();
generateWhoosh();
generateHeartbeat();
generateShimmer();
generatePop();
generateMysteryMusic(68);
console.log('All SFX and music generated successfully in public/audio!');
