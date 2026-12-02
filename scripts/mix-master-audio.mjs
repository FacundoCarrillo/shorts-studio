import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const AUDIO_DIR = path.join(ROOT, 'public', 'audio');
const TIMELINE_PATH = path.join(ROOT, 'src', 'data', 'timeline.json');

const SAMPLE_RATE = 44100;

function loadStereoWavFloat(filePath) {
  const buf = fs.readFileSync(filePath);
  let offset = 12;
  let dataOffset = 44;
  let dataSize = buf.length - 44;
  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const sz = buf.readUInt32LE(offset + 4);
    if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = sz;
      break;
    }
    offset += 8 + sz + (sz % 2);
  }
  const frames = Math.floor(dataSize / 4);
  const L = new Float32Array(frames);
  const R = new Float32Array(frames);
  let p = dataOffset;
  for (let i = 0; i < frames; i++) {
    L[i] = buf.readInt16LE(p) / 32768;
    R[i] = buf.readInt16LE(p + 2) / 32768;
    p += 4;
  }
  return { L, R, frames };
}

function saveStereoWavFloat(filePath, L, R) {
  const frames = L.length;
  const dataSize = frames * 4;
  const out = Buffer.alloc(44 + dataSize);
  out.write('RIFF', 0);
  out.writeUInt32LE(36 + dataSize, 4);
  out.write('WAVE', 8);
  out.write('fmt ', 12);
  out.writeUInt32LE(16, 16);
  out.writeUInt16LE(1, 20);
  out.writeUInt16LE(2, 22);
  out.writeUInt32LE(SAMPLE_RATE, 24);
  out.writeUInt32LE(SAMPLE_RATE * 4, 28);
  out.writeUInt16LE(4, 32);
  out.writeUInt16LE(16, 34);
  out.write('data', 36);
  out.writeUInt32LE(dataSize, 40);

  let p = 44;
  for (let i = 0; i < frames; i++) {
    const cl = Math.max(-0.98, Math.min(0.98, L[i]));
    const cr = Math.max(-0.98, Math.min(0.98, R[i]));
    out.writeInt16LE(Math.round(cl * 32767), p);
    out.writeInt16LE(Math.round(cr * 32767), p + 2);
    p += 4;
  }
  fs.writeFileSync(filePath, out);
}

function mixAt(mixL, mixR, sfx, timeSec, gainL = 1.0, gainR = gainL) {
  const start = Math.max(0, Math.floor(timeSec * SAMPLE_RATE));
  const end = Math.min(mixL.length, start + sfx.frames);
  for (let i = start; i < end; i++) {
    const k = i - start;
    mixL[i] += sfx.L[k] * gainL;
    mixR[i] += sfx.R[k] * gainR;
  }
}

const timeline = JSON.parse(fs.readFileSync(TIMELINE_PATH, 'utf8'));
const voice = loadStereoWavFloat(path.join(AUDIO_DIR, 'voiceover.wav'));
const music = loadStereoWavFloat(path.join(AUDIO_DIR, 'music-mystery.wav'));
const whoosh = loadStereoWavFloat(path.join(AUDIO_DIR, 'sfx-whoosh.wav'));
const impact = loadStereoWavFloat(path.join(AUDIO_DIR, 'sfx-impact.wav'));
const pop = loadStereoWavFloat(path.join(AUDIO_DIR, 'sfx-pop.wav'));

const totalSamples = voice.frames;
const mixL = new Float32Array(totalSamples);
const mixR = new Float32Array(totalSamples);

// Smooth voice envelope for automatic sidechain ducking
const voiceEnv = new Float32Array(totalSamples);
let env = 0;
for (let i = 0; i < totalSamples; i++) {
  const absV = Math.max(Math.abs(voice.L[i]), Math.abs(voice.R[i]));
  const coeff = absV > env ? 0.012 : 0.00018;
  env += coeff * (absV - env);
  voiceEnv[i] = env;
}

// 1. Foreground Voiceover + Subtle Auto-Ducked Background Tension Bed + Subtle Room/Street Air
let lpNoiseL = 0;
let lpNoiseR = 0;
let seed = 4242;
function nextNoise() {
  seed = (seed * 16807) % 2147483647;
  return ((seed - 1) / 2147483646) * 2 - 1;
}

const fadeOutStart = Math.floor(Math.max(0, timeline.totalDurationSec - 0.9) * SAMPLE_RATE);
for (let i = 0; i < totalSamples; i++) {
  const duck = 1.0 - Math.min(0.68, voiceEnv[i] * 1.75);
  let musicGain = 0.19 * duck;
  if (i > fadeOutStart) {
    musicGain *= Math.max(0, (totalSamples - i) / Math.max(1, totalSamples - fadeOutStart));
  }
  const mIdx = i % music.frames;

  // Subtle warm low-passed room/urban air bed so zero-silence cuts feel cohesive
  lpNoiseL += 0.025 * (nextNoise() - lpNoiseL);
  lpNoiseR += 0.025 * (nextNoise() - lpNoiseR);

  mixL[i] = voice.L[i] * 1.18 + music.L[mIdx] * musicGain + lpNoiseL * 0.012;
  mixR[i] = voice.R[i] * 1.18 + music.R[mIdx] * musicGain + lpNoiseR * 0.012;
}

// 2. Automatic subtle sfx-whoosh.wav on EVERY micro-scene transition!
let whooshCount = 0;
for (let i = 1; i < timeline.scenes.length; i++) {
  const cutSec = Math.max(0, timeline.scenes[i].startSec - 0.035);
  // Subtle stereo pan alternation so consecutive 2s cuts feel natural
  const panLeftBias = i % 2 === 0 ? 0.22 : 0.17;
  const panRightBias = i % 2 === 0 ? 0.17 : 0.22;
  mixAt(mixL, mixR, whoosh, cutSec, panLeftBias, panRightBias);
  whooshCount++;
}

// 3. Plot Twist sfx-impact.wav on the twist start (first 'giro' scene) and final punchline scene!
const firstTwistScene = timeline.scenes.find((s) => s.beat === 'giro');
const finalScene = timeline.scenes[timeline.scenes.length - 1];

if (firstTwistScene) {
  mixAt(mixL, mixR, impact, Math.max(0, firstTwistScene.startSec - 0.02), 0.48, 0.48);
}
if (finalScene && (!firstTwistScene || finalScene.id !== firstTwistScene.id)) {
  mixAt(mixL, mixR, impact, Math.max(0, finalScene.startSec - 0.02), 0.56, 0.56);
  mixAt(mixL, mixR, pop, Math.min(timeline.totalDurationSec - 0.3, finalScene.startSec + 0.35), 0.32, 0.32);
}

// 4. Soft studio limiter (-0.6 dBFS ceiling)
for (let i = 0; i < totalSamples; i++) {
  mixL[i] = Math.tanh(mixL[i] * 1.04) * 0.94;
  mixR[i] = Math.tanh(mixR[i] * 1.04) * 0.94;
}

const masterPath = path.join(AUDIO_DIR, 'master-mix.wav');
saveStereoWavFloat(masterPath, mixL, mixR);
console.log(`Master mix v2 ready! Inserted ${whooshCount} scene whooshes + plot twist impacts -> ${masterPath}`);
