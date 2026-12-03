import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const REMOTION_FFMPEG = path.join(ROOT, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe');
const FFMPEG = fs.existsSync(REMOTION_FFMPEG) ? REMOTION_FFMPEG : 'ffmpeg';

const TIMELINE_PATH = path.join(ROOT, 'src', 'data', 'timeline.json');
const PUBLISH_META_PATH = path.join(ROOT, 'src', 'data', 'publish-meta.json');

const QA_RULES = {
  minDurationSec: 28.0,
  maxDurationSec: 46.0,
  targetMinSec: 30.0,
  targetMaxSec: 45.0,
  expectedWidth: 1080,
  expectedHeight: 1920,
  minFileBytes: 100 * 1024,
  minMaxVolumeDb: -40.0,
  minMeanVolumeDb: -60.0,
  maxTitleChars: 60,
  expectedHashtagCount: 5,
};

function resolveVideoPath() {
  const idx = process.argv.indexOf('--video');
  if (idx !== -1 && process.argv[idx + 1]) {
    return path.resolve(ROOT, process.argv[idx + 1]);
  }
  if (fs.existsSync(PUBLISH_META_PATH)) {
    const meta = JSON.parse(fs.readFileSync(PUBLISH_META_PATH, 'utf8'));
    if (meta.videoPath) return path.resolve(ROOT, meta.videoPath);
  }
  if (fs.existsSync(TIMELINE_PATH)) {
    const tl = JSON.parse(fs.readFileSync(TIMELINE_PATH, 'utf8'));
    if (tl.storySlug) return path.join(ROOT, 'out', `${tl.storySlug}.mp4`);
  }
  return path.join(ROOT, 'out', 'short-video.mp4');
}

function parseDurationSec(stderr) {
  const m = stderr.match(/Duration:\s*(\d{2}):(\d{2}):(\d{2}(?:\.\d+)?)/);
  if (!m) return null;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

function parseResolution(stderr) {
  const videoLine = stderr.split(/\r?\n/).find((line) => /Stream #\d+:\d+.*Video:/.test(line));
  if (!videoLine) return null;
  // Match WxH token (avoid matching hex/bitrate or SAR/DAR like 1:1)
  const matches = [...videoLine.matchAll(/(?:,\s*|\s)(\d{3,5})x(\d{3,5})(?=\s|,|\[|$)/g)];
  if (matches.length === 0) return null;
  return { width: Number(matches[0][1]), height: Number(matches[0][2]), streamLine: videoLine.trim() };
}

function parseAudioStream(stderr) {
  const audioLine = stderr.split(/\r?\n/).find((line) => /Stream #\d+:\d+.*Audio:/.test(line));
  return {
    present: Boolean(audioLine),
    streamLine: audioLine ? audioLine.trim() : null,
  };
}

function readWavDataChunk(buf) {
  let offset = 12;
  while (offset + 8 <= buf.length) {
    const id = buf.toString('ascii', offset, offset + 4);
    const sz = buf.readUInt32LE(offset + 4);
    if (id === 'data') {
      return buf.subarray(offset + 8, Math.min(buf.length, offset + 8 + sz));
    }
    offset += 8 + sz + (sz % 2);
  }
  return Buffer.alloc(0);
}

function measurePcmDb(wavBuf) {
  const pcmBuf = readWavDataChunk(wavBuf);
  const totalSamples = Math.floor(pcmBuf.length / 2);
  if (totalSamples === 0) return { meanVolumeDb: -Infinity, maxVolumeDb: -Infinity, samples: 0 };
  let sumSq = 0;
  let peak = 0;
  for (let i = 0; i < totalSamples; i++) {
    const sample = Math.abs(pcmBuf.readInt16LE(i * 2)) / 32768;
    if (sample > peak) peak = sample;
    sumSq += sample * sample;
  }
  const rms = Math.sqrt(sumSq / totalSamples);
  const toDb = (v) => (v <= 1e-9 ? -96.0 : Number((20 * Math.log10(v)).toFixed(1)));
  return {
    meanVolumeDb: toDb(rms),
    maxVolumeDb: toDb(peak),
    samples: totalSamples,
  };
}

function resolveChannel() {
  if (fs.existsSync(PUBLISH_META_PATH)) {
    try {
      const meta = JSON.parse(fs.readFileSync(PUBLISH_META_PATH, 'utf8'));
      if (meta.channel) return meta.channel;
    } catch {}
  }
  if (fs.existsSync(TIMELINE_PATH)) {
    try {
      const tl = JSON.parse(fs.readFileSync(TIMELINE_PATH, 'utf8'));
      if (tl.channel) return tl.channel;
    } catch {}
  }
  return 'bruno';
}

function main() {
  const channel = resolveChannel();
  const minDur = channel === 'sabiasque' ? 15.0 : QA_RULES.minDurationSec;
  const maxDur = channel === 'sabiasque' ? 25.0 : QA_RULES.maxDurationSec;
  const videoPath = resolveVideoPath();
  const failures = [];
  const checks = [];

  console.log('=== QA AUTOMÁTICO PRE-PUBLICACIÓN ===');
  console.log(`Video:  ${videoPath}`);
  console.log(`FFmpeg: ${FFMPEG}`);

  // 1. Existence & file size
  if (!fs.existsSync(videoPath)) {
    failures.push(`El archivo MP4 no existe: ${videoPath}`);
  } else {
    const sizeBytes = fs.statSync(videoPath).size;
    const sizeMb = (sizeBytes / (1024 * 1024)).toFixed(2);
    if (sizeBytes < QA_RULES.minFileBytes) {
      failures.push(`El MP4 es demasiado pequeño (${sizeBytes} bytes); posible render corrupto.`);
    } else {
      checks.push(`Archivo MP4 existe (${sizeMb} MB)`);
    }
  }

  // 2. FFmpeg stream inspection + full audio WAV decode & level check
  if (failures.length === 0) {
    const tmpWav = path.join(os.tmpdir(), `shorts-qa-${process.pid}-${Date.now()}.wav`);
    let proc;
    try {
      proc = spawnSync(
        FFMPEG,
        ['-hide_banner', '-y', '-i', videoPath, '-vn', '-ar', '16000', '-ac', '1', '-sample_fmt', 's16', tmpWav],
        { encoding: 'utf8', maxBuffer: 10 * 1024 * 1024 }
      );

      const stderr = proc.stderr || '';

      if (proc.error) {
        failures.push(`Error ejecutando ffmpeg.exe: ${proc.error.message}`);
      } else {
        // Duration check
        const durationSec = parseDurationSec(stderr);
        if (durationSec === null) {
          failures.push('No se pudo leer la duración del MP4 desde ffmpeg.');
        } else if (durationSec < minDur || durationSec > maxDur) {
          failures.push(
            `Duración fuera de rango: ${durationSec.toFixed(2)}s (requerido: ${minDur}s–${maxDur}s).`
          );
        } else {
          checks.push(`Duración válida: ${durationSec.toFixed(2)}s (rango ${minDur}–${maxDur}s)`);
        }

        // Resolution check (1080x1920)
        const res = parseResolution(stderr);
        if (!res) {
          failures.push('No se encontró stream de video válido en el MP4.');
        } else if (res.width !== QA_RULES.expectedWidth || res.height !== QA_RULES.expectedHeight) {
          failures.push(
            `Resolución incorrecta: ${res.width}x${res.height} (requerido: ${QA_RULES.expectedWidth}x${QA_RULES.expectedHeight}).`
          );
        } else {
          checks.push(`Resolución válida: ${res.width}x${res.height} (9:16)`);
        }

        // Audio stream + decoded WAV signal validity check
        const audio = parseAudioStream(stderr);
        if (!audio.present) {
          failures.push('El MP4 no contiene pista de audio.');
        } else if (proc.status !== 0 || !fs.existsSync(tmpWav)) {
          failures.push(`ffmpeg.exe devolvió código ${proc.status} al decodificar el audio del MP4.`);
        } else {
          const levels = measurePcmDb(fs.readFileSync(tmpWav));
          if (levels.samples < 16000) {
            failures.push(`Pista de audio demasiado corta (${levels.samples} muestras decodificadas).`);
          } else if (levels.maxVolumeDb < QA_RULES.minMaxVolumeDb || levels.meanVolumeDb < QA_RULES.minMeanVolumeDb) {
            failures.push(
              `Audio inválido o silencioso (RMS: ${levels.meanVolumeDb} dB, peak: ${levels.maxVolumeDb} dB).`
            );
          } else {
            checks.push(`Audio válido decodificado (RMS: ${levels.meanVolumeDb} dB, peak: ${levels.maxVolumeDb} dB)`);
          }
        }
      }
    } finally {
      if (fs.existsSync(tmpWav)) fs.unlinkSync(tmpWav);
    }
  }

  // 3. Social metadata validation (src/data/publish-meta.json)
  if (!fs.existsSync(PUBLISH_META_PATH)) {
    failures.push(`Falta el archivo de metadatos: ${PUBLISH_META_PATH}`);
  } else {
    try {
      const meta = JSON.parse(fs.readFileSync(PUBLISH_META_PATH, 'utf8'));
      const title = String(meta.youtubeTitle || '');
      const caption = String(meta.socialCaption || '');
      const tags = meta.hashtags;

      if (!title || title.length > QA_RULES.maxTitleChars) {
        failures.push(`youtubeTitle inválido (${title.length} chars; máx. ${QA_RULES.maxTitleChars}).`);
      } else if (!/#Shorts\b/i.test(title)) {
        failures.push("youtubeTitle debe incluir '#Shorts'.");
      } else {
        checks.push(`youtubeTitle válido (${title.length}/${QA_RULES.maxTitleChars} chars): "${title}"`);
      }

      if (!caption.trim()) {
        failures.push('socialCaption está vacío en publish-meta.json.');
      } else {
        checks.push(`socialCaption válido (${caption.length} chars)`);
      }

      if (!Array.isArray(tags) || tags.length !== QA_RULES.expectedHashtagCount) {
        failures.push(
          `hashtags debe tener exactamente ${QA_RULES.expectedHashtagCount} etiquetas (tiene ${Array.isArray(tags) ? tags.length : 0}).`
        );
      } else {
        checks.push(`hashtags válidos (${tags.join(' ')})`);
      }
    } catch (err) {
      failures.push(`Error leyendo publish-meta.json: ${err.message}`);
    }
  }

  console.log('');
  for (const ok of checks) console.log(`  [OK]   ${ok}`);
  for (const err of failures) console.error(`  [FAIL] ${err}`);

  if (failures.length > 0) {
    console.error(`\n[QA ABORTADO] Se detectaron ${failures.length} error(es). Publicación cancelada.`);
    process.exit(1);
  }

  console.log('\n[QA APROBADO] El video y los metadatos están listos para publicar.');
}

main();
