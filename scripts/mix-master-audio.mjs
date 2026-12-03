import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const AUDIO_DIR = path.join(ROOT, 'public', 'audio');
const SFX_DIR = path.join(ROOT, 'public', 'sfx');
const MUSIC_DIR = path.join(ROOT, 'public', 'music');
const TIMELINE_PATH = path.join(ROOT, 'src', 'data', 'timeline.json');
const REMOTION_FFMPEG = path.join(ROOT, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe');
const FFMPEG = fs.existsSync(REMOTION_FFMPEG) ? REMOTION_FFMPEG : 'ffmpeg';

const SAMPLE_RATE = 44100;

function readWavFloat(filePath) {
  const buf = fs.readFileSync(filePath);
  let offset = 12;
  let dataOffset = 44;
  let dataSize = buf.length - 44;
  let channels = 2;
  let sampleRate = SAMPLE_RATE;

  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const sz = buf.readUInt32LE(offset + 4);
    if (id === 'fmt ') {
      channels = buf.readUInt16LE(offset + 10);
      sampleRate = buf.readUInt32LE(offset + 12);
    } else if (id === 'data') {
      dataOffset = offset + 8;
      dataSize = Math.min(sz, buf.length - dataOffset);
      break;
    }
    offset += 8 + sz + (sz % 2);
  }

  // If format is non-44.1kHz or mono, normalize transparently via ffmpeg
  if (channels !== 2 || sampleRate !== SAMPLE_RATE) {
    return decodeAudioViaFfmpeg(filePath);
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

function decodeAudioViaFfmpeg(inputPath) {
  const tmpWav = path.join(os.tmpdir(), `shorts-mix-${process.pid}-${Date.now()}-${Math.random().toString(16).slice(2)}.wav`);
  try {
    execFileSync(FFMPEG, [
      '-y', '-i', inputPath,
      '-ar', String(SAMPLE_RATE),
      '-ac', '2',
      '-sample_fmt', 's16',
      tmpWav,
    ], { stdio: 'ignore' });
    return readWavFloat(tmpWav);
  } finally {
    if (fs.existsSync(tmpWav)) fs.unlinkSync(tmpWav);
  }
}

function loadAsset(dir, baseName, fallbackPath = null) {
  const wavPath = path.join(dir, `${baseName}.wav`);
  const mp3Path = path.join(dir, `${baseName}.mp3`);
  if (fs.existsSync(wavPath)) return readWavFloat(wavPath);
  if (fs.existsSync(mp3Path)) return decodeAudioViaFfmpeg(mp3Path);
  if (fallbackPath && fs.existsSync(fallbackPath)) return readWavFloat(fallbackPath);
  throw new Error(`Missing audio asset "${baseName}" in ${dir} (.wav or .mp3). Run node scripts/generate-sfx-music.mjs first.`);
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
const voice = readWavFloat(path.join(AUDIO_DIR, 'voiceover.wav'));

const channel = timeline.channel || (timeline.sabiasque ? 'sabiasque' : timeline.simulation ? 'qps' : 'bruno');
const isQps = channel === 'qps';
const isSabiasQue = channel === 'sabiasque';

// Load channel-appropriate music beds (preserves any custom user .wav/.mp3 dropped in public/music/)
const musicTracks = isSabiasQue
  ? {
      curious: loadAsset(MUSIC_DIR, 'sabiasque-chill', path.join(MUSIC_DIR, 'curious.wav')),
      tension: loadAsset(MUSIC_DIR, 'sabiasque-chill', path.join(MUSIC_DIR, 'curious.wav')),
      twist: loadAsset(MUSIC_DIR, 'sabiasque-chill', path.join(MUSIC_DIR, 'curious.wav')),
    }
  : isQps
    ? {
        curious: loadAsset(MUSIC_DIR, 'roblox-upbeat', path.join(MUSIC_DIR, 'curious.wav')),
        tension: loadAsset(MUSIC_DIR, 'roblox-upbeat', path.join(MUSIC_DIR, 'tension.wav')),
        twist: loadAsset(MUSIC_DIR, 'twist'),
      }
    : {
        curious: loadAsset(MUSIC_DIR, 'curious'),
        tension: loadAsset(MUSIC_DIR, 'tension'),
        twist: loadAsset(MUSIC_DIR, 'twist'),
      };

// Hard deadpan music cut right at the punchline impact for sabiasque!
const sabiasQuePunchScene = isSabiasQue
  ? (timeline.scenes || []).find((s) => s.beat === 'remate')
  : null;
const musicHardCutSample = sabiasQuePunchScene
  ? Math.floor((sabiasQuePunchScene.startSec || 0) * SAMPLE_RATE)
  : null;

// Load diegetic SFX library (public/sfx/*.wav|mp3)
const sfxAudio = {
  money: loadAsset(SFX_DIR, 'money'),
  tick: loadAsset(SFX_DIR, 'tick'),
  knock: loadAsset(SFX_DIR, 'knock'),
  gasp: loadAsset(SFX_DIR, 'gasp'),
  heartbeat: loadAsset(SFX_DIR, 'heartbeat'),
  whoosh: loadAsset(SFX_DIR, 'whoosh'),
  boom: loadAsset(SFX_DIR, 'boom'),
  phone: loadAsset(SFX_DIR, 'phone', path.join(SFX_DIR, 'tick.wav')),
  alarm: loadAsset(SFX_DIR, 'alarm', path.join(SFX_DIR, 'tick.wav')),
};

const SFX_CONFIG = {
  money: { audio: sfxAudio.money, defaultGain: 0.44, defaultOffset: 0.04 },
  tick: { audio: sfxAudio.tick, defaultGain: 0.40, defaultOffset: 0.05 },
  knock: { audio: sfxAudio.knock, defaultGain: 0.54, defaultOffset: 0.03 },
  gasp: { audio: sfxAudio.gasp, defaultGain: 0.46, defaultOffset: 0.04 },
  heartbeat: { audio: sfxAudio.heartbeat, defaultGain: 0.52, defaultOffset: 0.02 },
  whoosh: { audio: sfxAudio.whoosh, defaultGain: 0.24, defaultOffset: -0.03 },
  boom: { audio: sfxAudio.boom, defaultGain: 0.58, defaultOffset: -0.02 },
  phone: { audio: sfxAudio.phone, defaultGain: 0.42, defaultOffset: 0.04 },
  alarm: { audio: sfxAudio.alarm, defaultGain: 0.34, defaultOffset: 0.04 },
  // Legacy aliases
  cash: { audio: sfxAudio.money, defaultGain: 0.44, defaultOffset: 0.04 },
  coins: { audio: sfxAudio.money, defaultGain: 0.36, defaultOffset: 0.06 },
  impact: { audio: sfxAudio.boom, defaultGain: 0.58, defaultOffset: -0.02 },
};

const totalSamples = voice.frames;
const mixL = new Float32Array(totalSamples);
const mixR = new Float32Array(totalSamples);

// Smooth voice envelope for responsive sidechain ducking (fast attack ~18ms, smooth release ~220ms)
const voiceEnv = new Float32Array(totalSamples);
let env = 0;
for (let i = 0; i < totalSamples; i++) {
  const absV = Math.max(Math.abs(voice.L[i]), Math.abs(voice.R[i]));
  const coeff = absV > env ? 0.008 : 0.00016;
  env += coeff * (absV - env);
  voiceEnv[i] = env;
}

// Per-sample mood & environment map for smooth crossfades
const moodCodeBySample = new Uint8Array(totalSamples); // 0=curious, 1=tension, 2=twist
const envCodeBySample = new Uint8Array(totalSamples);  // 0=home, 1=office, 2=street

for (const scene of timeline.scenes || []) {
  const s0 = Math.max(0, Math.floor((scene.startSec || 0) * SAMPLE_RATE));
  const s1 = Math.min(totalSamples, Math.floor((scene.endSec || 0) * SAMPLE_RATE));
  const mood = scene.mood || (scene.beat === 'gancho' || scene.beat === 'facil' ? 'curious' : scene.beat === 'giro' ? 'twist' : 'tension');
  const mCode = mood === 'twist' ? 2 : mood === 'tension' ? 1 : 0;
  moodCodeBySample.fill(mCode, s0, s1);

  const eCode =
    scene.env === 'house_front_street' || scene.env === 'street-night'
      ? 2
      : scene.env === 'ministry_office' || scene.env === 'office' || scene.env === 'police-station'
        ? 1
        : 0;
  envCodeBySample.fill(eCode, s0, s1);
}

// Keep tension music full during the 6-second ChoiceOverlay freeze, only fading out in the last 0.35s
const fadeOutStart = Math.floor(
  Math.max(0, timeline.totalDurationSec - (timeline.choice ? 0.38 : 0.85)) * SAMPLE_RATE
);

// 1. Voiceover + Crossfaded 3-Act Music Bed with Sidechain Ducking + Subtle Scene Ambience
let wCurious = moodCodeBySample[0] === 0 ? 1 : 0;
let wTension = moodCodeBySample[0] === 1 ? 1 : 0;
let wTwist = moodCodeBySample[0] === 2 ? 1 : 0;

let streetWeight = 0;
let officeWeight = 0;
let lpNoiseL = 0;
let lpNoiseR = 0;
let rumble = 0;
let seed = 4242;
function nextNoise() {
  seed = (seed * 16807) % 2147483647;
  return ((seed - 1) / 2147483646) * 2 - 1;
}

const MOOD_XFER = 0.00014; // ~0.45s smooth musical crossfade between acts

for (let i = 0; i < totalSamples; i++) {
  // Sidechain ducking: music dips cleanly when voice is active, breathes up in gaps
  const duck = 1.0 - Math.min(0.74, voiceEnv[i] * 2.1);
  let masterMusicGain = (isQps || isSabiasQue ? 0.27 : 0.23) * duck;
  if (musicHardCutSample !== null && i >= musicHardCutSample) {
    // Crisp 40ms comedic hard cut to dead silence right on impact!
    const cutFade = Math.max(0, 1 - (i - musicHardCutSample) / Math.floor(0.04 * SAMPLE_RATE));
    masterMusicGain *= cutFade;
  } else if (i > fadeOutStart) {
    masterMusicGain *= Math.max(0, (totalSamples - i) / Math.max(1, totalSamples - fadeOutStart));
  }

  // Crossfade weights across the 3 mood music beds
  const mCode = moodCodeBySample[i];
  wCurious += MOOD_XFER * ((mCode === 0 ? 1 : 0) - wCurious);
  wTension += MOOD_XFER * ((mCode === 1 ? 1 : 0) - wTension);
  wTwist += MOOD_XFER * ((mCode === 2 ? 1 : 0) - wTwist);

  const iC = i % musicTracks.curious.frames;
  const iT = i % musicTracks.tension.frames;
  const iW = i % musicTracks.twist.frames;

  const musL =
    musicTracks.curious.L[iC] * wCurious +
    musicTracks.tension.L[iT] * wTension +
    musicTracks.twist.L[iW] * wTwist;
  const musR =
    musicTracks.curious.R[iC] * wCurious +
    musicTracks.tension.R[iT] * wTension +
    musicTracks.twist.R[iW] * wTwist;

  // Environmental room/street ambience
  const eCode = envCodeBySample[i];
  streetWeight += 0.00025 * ((eCode === 2 ? 1 : 0) - streetWeight);
  officeWeight += 0.00025 * ((eCode === 1 ? 1 : 0) - officeWeight);

  const nL = nextNoise();
  const nR = nextNoise();
  const cutoff = 0.022 + officeWeight * 0.014 + streetWeight * 0.032;
  lpNoiseL += cutoff * (nL - lpNoiseL);
  lpNoiseR += cutoff * (nR - lpNoiseR);
  rumble += 0.003 * (nL - rumble);

  const ambGain = 0.010 + officeWeight * 0.003 + streetWeight * 0.008;
  const ambL = lpNoiseL * ambGain + rumble * streetWeight * 0.016;
  const ambR = lpNoiseR * ambGain + rumble * streetWeight * 0.016;

  mixL[i] = voice.L[i] * 1.18 + musL * masterMusicGain + ambL;
  mixR[i] = voice.R[i] * 1.18 + musR * masterMusicGain + ambR;
}

// 2. Automatic subtle whoosh on EVERY micro-scene cut
let whooshCount = 0;
for (let i = 1; i < timeline.scenes.length; i++) {
  const cutSec = Math.max(0, timeline.scenes[i].startSec - 0.03);
  const panL = i % 2 === 0 ? 0.21 : 0.16;
  const panR = i % 2 === 0 ? 0.16 : 0.21;
  mixAt(mixL, mixR, sfxAudio.whoosh, cutSec, panL, panR);
  whooshCount++;
}

// 3. Per-scene diegetic SFX cues from current-story.mjs (`sfx: "knock"` or `sfx: ["money", "tick"]`)
const sfxCounts = {};
const scenesWithBoom = new Set();

for (const scene of timeline.scenes || []) {
  const rawSfx = scene.sfx;
  const cues = !rawSfx ? [] : Array.isArray(rawSfx) ? rawSfx : [rawSfx];
  for (const cue of cues) {
    const name = typeof cue === 'string' ? cue : cue && cue.name;
    if (!name) continue;
    const entry = SFX_CONFIG[name];
    if (!entry) {
      console.warn(`  [!] Unknown SFX cue "${name}" on scene ${scene.id}`);
      continue;
    }
    const offsetSec = typeof cue === 'object' && typeof cue.offsetSec === 'number' ? cue.offsetSec : entry.defaultOffset;
    const gain = typeof cue === 'object' && typeof cue.gain === 'number' ? cue.gain : entry.defaultGain;
    const atSec = Math.max(0, (scene.startSec || 0) + offsetSec);
    mixAt(mixL, mixR, entry.audio, atSec, gain, gain);
    sfxCounts[name] = (sfxCounts[name] || 0) + 1;
    if (name === 'boom' || name === 'impact') scenesWithBoom.add(scene.id);
  }
}

// 4. Twist impact boom + 6-second ChoiceOverlay freeze tension pulse
const firstTwistScene = timeline.scenes.find((s) => s.beat === 'giro' || s.beat === 'decision');
const finalScene = timeline.scenes[timeline.scenes.length - 1];

if (timeline.choice && typeof timeline.choice.startSec === 'number') {
  const cStart = timeline.choice.startSec;
  mixAt(mixL, mixR, sfxAudio.boom, Math.max(0, cStart - 0.02), 0.54, 0.54);
  sfxCounts.boom = (sfxCounts.boom || 0) + 1;
  // Layer rhythmic suspense heartbeat pulses across the 6s voting freeze
  for (let offset = 0.4; offset < (timeline.choice.durationSec || 6) - 0.8; offset += 1.45) {
    mixAt(mixL, mixR, sfxAudio.heartbeat, cStart + offset, 0.42, 0.42);
    sfxCounts.heartbeat = (sfxCounts.heartbeat || 0) + 1;
  }
} else {
  if (firstTwistScene && !scenesWithBoom.has(firstTwistScene.id)) {
    mixAt(mixL, mixR, sfxAudio.boom, Math.max(0, firstTwistScene.startSec - 0.02), 0.44, 0.44);
    scenesWithBoom.add(firstTwistScene.id);
    sfxCounts.boom = (sfxCounts.boom || 0) + 1;
  }
  if (finalScene && !scenesWithBoom.has(finalScene.id)) {
    mixAt(mixL, mixR, sfxAudio.boom, Math.max(0, finalScene.startSec - 0.02), 0.56, 0.56);
    sfxCounts.boom = (sfxCounts.boom || 0) + 1;
  }
}

// 5. Soft studio limiter (-0.6 dBFS ceiling)
for (let i = 0; i < totalSamples; i++) {
  mixL[i] = Math.tanh(mixL[i] * 1.04) * 0.94;
  mixR[i] = Math.tanh(mixR[i] * 1.04) * 0.94;
}

const masterPath = path.join(AUDIO_DIR, 'master-mix.wav');
saveStereoWavFloat(masterPath, mixL, mixR);
const cueSummary = Object.entries(sfxCounts).map(([k, v]) => `${k}×${v}`).join(', ') || 'none';
console.log(`Master mix ready! 3-act music crossfade (curious/tension/twist) + sidechain ducking + ${whooshCount} whooshes + diegetic SFX (${cueSummary}) -> ${masterPath}`);
