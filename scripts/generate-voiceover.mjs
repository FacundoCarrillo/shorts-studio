import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { EdgeTTS } from 'node-edge-tts';
import { STORY } from '../src/story/current-story.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const AUDIO_DIR = path.join(ROOT, 'public', 'audio');
const TEMP_DIR = path.join(ROOT, 'temp_tts');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const FFMPEG = path.join(ROOT, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe');

const SAMPLE_RATE = 44100;
const BYTES_PER_FRAME = 4; // 16-bit stereo
const FPS = 30;

fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(TEMP_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

function normalizeToken(w) {
  return w.toLowerCase().replace(/[¡!¿?.,;:"]/g, '').trim();
}

// Re-attach clean Spanish punctuation onto EdgeTTS tokens without glued spaces
function attachPunctuation(originalText, subTokens) {
  const rawTokens = originalText.trim().split(/\s+/).filter(Boolean);
  if (rawTokens.length === subTokens.length) {
    return subTokens.map((t, idx) => ({
      ...t,
      word: rawTokens[idx].trim(),
    }));
  }
  let rIdx = 0;
  return subTokens.map((t) => {
    const cleanSub = normalizeToken(t.part);
    for (let look = 0; look < 3 && rIdx + look < rawTokens.length; look++) {
      const cand = normalizeToken(rawTokens[rIdx + look]);
      if (cand && (cand.includes(cleanSub) || cleanSub.includes(cand))) {
        const chosen = rawTokens[rIdx + look].trim();
        rIdx = rIdx + look + 1;
        return { ...t, word: chosen };
      }
    }
    return { ...t, word: String(t.part).trim() };
  });
}

function readWavDataChunk(buf) {
  let offset = 12;
  while (offset + 8 <= buf.length) {
    const chunkId = buf.toString('ascii', offset, offset + 4);
    const chunkSize = buf.readUInt32LE(offset + 4);
    if (chunkId === 'data') {
      return buf.subarray(offset + 8, offset + 8 + chunkSize);
    }
    offset += 8 + chunkSize + (chunkSize % 2);
  }
  throw new Error('WAV data chunk not found');
}

function writeMasterWav(filePath, pcmBuffers) {
  const totalBytes = pcmBuffers.reduce((acc, b) => acc + b.length, 0);
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + totalBytes, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(2, 22);
  header.writeUInt32LE(SAMPLE_RATE, 24);
  header.writeUInt32LE(SAMPLE_RATE * 4, 28);
  header.writeUInt16LE(4, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(totalBytes, 40);

  fs.writeFileSync(filePath, Buffer.concat([header, ...pcmBuffers]));
}

/**
 * Sample-accurate silence trimmer & internal >80ms pause compactor.
 * - Strips leading/trailing silence using 10ms RMS windows.
 * - Compresses any internal silent gap > 80ms down to 45ms.
 * - Returns compacted stereo PCM buffer + exact time remapper oldMs -> newMs.
 */
function compactSilencePcm(pcmBuffer, wordSubs) {
  const totalSamples = Math.floor(pcmBuffer.length / BYTES_PER_FRAME);
  const winSamples = Math.floor(0.01 * SAMPLE_RATE); // 10ms window = 441 samples
  const numWins = Math.ceil(totalSamples / winSamples);
  const RMS_THRESHOLD = 0.011; // ~ -39 dBFS

  const activeWin = new Uint8Array(numWins);
  for (let w = 0; w < numWins; w++) {
    const s0 = w * winSamples;
    const s1 = Math.min(totalSamples, s0 + winSamples);
    let sumSq = 0;
    for (let s = s0; s < s1; s++) {
      const p = s * BYTES_PER_FRAME;
      const l = pcmBuffer.readInt16LE(p) / 32768;
      sumSq += l * l;
    }
    const rms = Math.sqrt(sumSq / Math.max(1, s1 - s0));
    if (rms >= RMS_THRESHOLD) activeWin[w] = 1;
  }

  let firstActive = 0;
  while (firstActive < numWins && !activeWin[firstActive]) firstActive++;
  let lastActive = numWins - 1;
  while (lastActive > firstActive && !activeWin[lastActive]) lastActive--;

  // Fallback to word boundaries if whole buffer was ultra-quiet
  if (firstActive >= lastActive && wordSubs.length > 0) {
    firstActive = Math.max(0, Math.floor(wordSubs[0].start / 10) - 2);
    lastActive = Math.min(numWins - 1, Math.ceil(wordSubs[wordSubs.length - 1].end / 10) + 2);
  }

  // Keep 20ms soft pre-roll and 30ms soft post-roll (inter-scene gap <= 50ms, strictly < 80ms!)
  const startWin = Math.max(0, firstActive - 2);
  const endWin = Math.min(numWins - 1, lastActive + 3);

  // Build kept window mask: compress internal silent runs > 8 windows (80ms) down to 4 windows (40ms)
  const keepWin = new Uint8Array(numWins);
  let idx = startWin;
  while (idx <= endWin) {
    if (activeWin[idx]) {
      keepWin[idx] = 1;
      idx++;
    } else {
      let runEnd = idx;
      while (runEnd <= endWin && !activeWin[runEnd]) runEnd++;
      const runLen = runEnd - idx; // each window = 10ms
      if (runLen > 8) {
        // Silence > 80ms! Keep first 20ms + last 20ms (40ms total) and remove the dead middle
        keepWin[idx] = 1;
        keepWin[idx + 1] = 1;
        keepWin[runEnd - 2] = 1;
        keepWin[runEnd - 1] = 1;
      } else {
        for (let k = idx; k < runEnd; k++) keepWin[k] = 1;
      }
      idx = runEnd;
    }
  }

  // Build cumulative sample map per window + compacted PCM
  const winNewSampleStart = new Int32Array(numWins + 1);
  const keptSlices = [];
  let accSamples = 0;

  for (let w = 0; w < numWins; w++) {
    winNewSampleStart[w] = accSamples;
    if (keepWin[w]) {
      const s0 = w * winSamples;
      const s1 = Math.min(totalSamples, s0 + winSamples);
      const slice = Buffer.from(pcmBuffer.subarray(s0 * BYTES_PER_FRAME, s1 * BYTES_PER_FRAME));
      keptSlices.push(slice);
      accSamples += (s1 - s0);
    }
  }
  winNewSampleStart[numWins] = accSamples;

  const outPcm = Buffer.concat(keptSlices);

  // Apply 10ms anti-click fade-in and fade-out at clip boundaries
  const fadeSamples = Math.min(Math.floor(0.01 * SAMPLE_RATE), Math.floor(accSamples / 4));
  for (let i = 0; i < fadeSamples; i++) {
    const gIn = i / fadeSamples;
    const pIn = i * BYTES_PER_FRAME;
    outPcm.writeInt16LE(Math.round(outPcm.readInt16LE(pIn) * gIn), pIn);
    outPcm.writeInt16LE(Math.round(outPcm.readInt16LE(pIn + 2) * gIn), pIn + 2);

    const gOut = i / fadeSamples;
    const pOut = (accSamples - 1 - i) * BYTES_PER_FRAME;
    outPcm.writeInt16LE(Math.round(outPcm.readInt16LE(pOut) * gOut), pOut);
    outPcm.writeInt16LE(Math.round(outPcm.readInt16LE(pOut + 2) * gOut), pOut + 2);
  }

  function mapMsToNewSec(rawMs) {
    const rawSamples = Math.max(0, (rawMs / 1000) * SAMPLE_RATE);
    const w = Math.min(numWins - 1, Math.floor(rawSamples / winSamples));
    const rem = rawSamples - w * winSamples;
    const mappedSamples = winNewSampleStart[w] + (keepWin[w] ? rem : 0);
    return mappedSamples / SAMPLE_RATE;
  }

  return {
    pcm: outPcm,
    samples: accSamples,
    mapMsToNewSec,
  };
}

async function main() {
  const tts = new EdgeTTS({
    voice: 'es-AR-TomasNeural',
    lang: 'es-AR',
    outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
    saveSubtitles: true,
    rate: '+18%',
    pitch: '-2Hz',
    timeout: 25000,
  });

  const pcmChunks = [];
  const timelineScenes = [];
  const wordTimestamps = [];

  // Tiny 60ms initial pad (< 80ms)
  let currentSamples = Math.floor(0.06 * SAMPLE_RATE);
  pcmChunks.push(Buffer.alloc(currentSamples * BYTES_PER_FRAME));

  for (let i = 0; i < STORY.scenes.length; i++) {
    const scene = STORY.scenes[i];
    const mp3Path = path.join(TEMP_DIR, `v2_${scene.id}.mp3`);
    const subPath = `${mp3Path}.json`;
    const wavPath = path.join(TEMP_DIR, `v2_${scene.id}.wav`);
    const metaPath = `${mp3Path}.txt`;
    const cacheKey = `${scene.text}|es-AR-TomasNeural|+18%|-2Hz`;

    const isCached =
      fs.existsSync(mp3Path) &&
      fs.existsSync(subPath) &&
      fs.statSync(mp3Path).size > 256 &&
      (!fs.existsSync(metaPath) || fs.readFileSync(metaPath, 'utf8') === cacheKey);

    if (!isCached) {
      console.log(`Synthesizing [${scene.id}] (${i + 1}/${STORY.scenes.length}): "${scene.text}"`);
      for (let attempt = 1; attempt <= 4; attempt++) {
        try {
          await tts.ttsPromise(scene.text, mp3Path);
          fs.writeFileSync(metaPath, cacheKey);
          await new Promise((r) => setTimeout(r, 380));
          break;
        } catch (err) {
          if (attempt === 4) throw err;
          const waitMs = attempt * 1800;
          console.warn(`  Retry ${attempt}/3 on [${scene.id}] after ${waitMs}ms (${err.message})...`);
          await new Promise((r) => setTimeout(r, waitMs));
        }
      }
    } else {
      fs.writeFileSync(metaPath, cacheKey);
      console.log(`Cached [${scene.id}] (${i + 1}/${STORY.scenes.length})`);
    }

    execFileSync(FFMPEG, [
      '-y', '-i', mp3Path,
      '-ar', String(SAMPLE_RATE),
      '-ac', '2',
      '-sample_fmt', 's16',
      wavPath,
    ], { stdio: 'ignore' });

    const wavBuf = fs.readFileSync(wavPath);
    const rawPcm = readWavDataChunk(wavBuf);
    const rawSubs = JSON.parse(fs.readFileSync(subPath, 'utf8'));
    const alignedSubs = attachPunctuation(scene.text, rawSubs);

    const { pcm, samples, mapMsToNewSec } = compactSilencePcm(rawPcm, alignedSubs);

    const sceneStartSec = currentSamples / SAMPLE_RATE;
    // Add 25ms micro-breath between scenes (total inter-block silence ~55ms, strictly <= 80ms!)
    const tailGapSamples = i === STORY.scenes.length - 1
      ? Math.floor(0.28 * SAMPLE_RATE)
      : Math.floor(0.025 * SAMPLE_RATE);

    const sceneEndSec = (currentSamples + samples + tailGapSamples) / SAMPLE_RATE;

    for (let k = 0; k < alignedSubs.length; k++) {
      const w = alignedSubs[k];
      const cleanWord = String(w.word).replace(/\s+/g, '').trim();
      if (!cleanWord) continue;

      const wStart = sceneStartSec + mapMsToNewSec(w.start);
      let wEnd = sceneStartSec + mapMsToNewSec(w.end);
      if (wEnd <= wStart + 0.06) wEnd = wStart + 0.09;

      wordTimestamps.push({
        index: wordTimestamps.length,
        word: cleanWord,
        sceneId: scene.id,
        startSec: Number(wStart.toFixed(3)),
        endSec: Number(wEnd.toFixed(3)),
        startFrame: Math.round(wStart * FPS),
        endFrame: Math.max(Math.round(wStart * FPS) + 2, Math.round(wEnd * FPS)),
      });
    }

    timelineScenes.push({
      index: i,
      id: scene.id,
      beat: scene.beat,
      camera: scene.camera,
      env: scene.env,
      prop: scene.prop,
      text: scene.text,
      actors: scene.actors,
      startSec: Number(sceneStartSec.toFixed(3)),
      endSec: Number(sceneEndSec.toFixed(3)),
      durationSec: Number((sceneEndSec - sceneStartSec).toFixed(3)),
      startFrame: i === 0 ? 0 : Math.round(sceneStartSec * FPS),
      endFrame: Math.round(sceneEndSec * FPS),
    });

    pcmChunks.push(pcm);
    pcmChunks.push(Buffer.alloc(tailGapSamples * BYTES_PER_FRAME));
    currentSamples += samples + tailGapSamples;
  }

  // Ensure contiguous scene frame intervals with zero black frame gaps
  for (let i = 0; i < timelineScenes.length - 1; i++) {
    timelineScenes[i].endFrame = timelineScenes[i + 1].startFrame;
  }

  // Prevent overlapping word frames so strictly 1 word renders on screen at any frame
  for (let i = 0; i < wordTimestamps.length - 1; i++) {
    if (wordTimestamps[i].endFrame > wordTimestamps[i + 1].startFrame) {
      wordTimestamps[i].endFrame = wordTimestamps[i + 1].startFrame;
    }
    if (wordTimestamps[i].endFrame <= wordTimestamps[i].startFrame) {
      wordTimestamps[i].endFrame = wordTimestamps[i].startFrame + 1;
    }
  }

  const totalDurationSec = Number((currentSamples / SAMPLE_RATE).toFixed(3));
  const totalFrames = Math.ceil(totalDurationSec * FPS);
  timelineScenes[timelineScenes.length - 1].endFrame = totalFrames;

  const outVoicePath = path.join(AUDIO_DIR, 'voiceover.wav');
  writeMasterWav(outVoicePath, pcmChunks);

  const timeline = {
    storySlug: STORY.slug,
    storyTitle: STORY.title,
    voice: 'es-AR-TomasNeural',
    rate: '+18%',
    pitch: '-2Hz',
    fps: FPS,
    totalDurationSec,
    totalFrames,
    sceneCount: timelineScenes.length,
    wordCount: wordTimestamps.length,
    scenes: timelineScenes,
    wordTimestamps,
  };

  const timelinePath = path.join(DATA_DIR, 'timeline.json');
  fs.writeFileSync(timelinePath, JSON.stringify(timeline, null, 2));

  console.log(`\nVoiceover v2 ready! Total: ${totalDurationSec}s (${totalFrames} frames @ ${FPS}fps)`);
  console.log(`Scenes: ${timelineScenes.length} | Words: ${wordTimestamps.length}`);
  for (const s of timelineScenes) {
    console.log(`  [${s.id}] frames ${s.startFrame}..${s.endFrame} (${s.durationSec}s) | ${s.camera} | ${s.env}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
