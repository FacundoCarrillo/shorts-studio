import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import 'dotenv/config';
import { EdgeTTS } from 'node-edge-tts';
import { STORY } from '../src/story/current-story.mjs';
import { validateStory } from './validate-story.mjs';
import { loadCampaignState, parseChoiceArg, applyChoiceToCampaign } from './campaign-manager.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const AUDIO_DIR = path.join(ROOT, 'public', 'audio');
const TEMP_DIR = path.join(ROOT, 'temp_tts');
const DATA_DIR = path.join(ROOT, 'src', 'data');
const REMOTION_FFMPEG = path.join(ROOT, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe');
const FFMPEG = fs.existsSync(REMOTION_FFMPEG) ? REMOTION_FFMPEG : 'ffmpeg';

const SAMPLE_RATE = 44100;
const BYTES_PER_FRAME = 4; // 16-bit stereo
const FPS = 30;
const DEFAULT_ELEVENLABS_VOICE_ID = 'pNInz6obpgDQGcFmaJgB'; // Adam (fallback)

const CHANNEL_VOICE_PROFILES = {
  bruno: {
    envVar: 'ELEVENLABS_VOICE_ID_BRUNO',
    defaultVoiceId: 'pNInz6obpgDQGcFmaJgB', // Adam (alt: Brian nPczCjzI2devNBz1zQrb)
    stability: 0.45,
    similarity_boost: 0.80,
    style: 0.40,
    speed: 1.12,
    geminiEnvVar: 'GEMINI_VOICE_BRUNO',
    geminiVoice: 'Iapetus', // alt: Alnilam
    geminiStyle: 'Hablá RÁPIDO, firme, nítido y atrapante como un narrador viral de YouTube Shorts de suspenso, con urgencia y sin pausas lentas. Leé exactamente el siguiente texto de corrido sin agregar palabras:',
    geminiTempo: 1.06,
    googleEnvVar: 'GOOGLE_TTS_VOICE_BRUNO',
    googleVoice: 'es-US-Neural2-B',
    googleLang: 'es-US',
    googleRate: 1.10,
    googlePitch: -2.5,
  },
  qps: {
    envVar: 'ELEVENLABS_VOICE_ID_QPS',
    defaultVoiceId: 'TX3LPaxmHKxFdv7VOQHJ', // Liam (alt: Charlie IKne3meq5aSn9XLyUdCD)
    stability: 0.32,
    similarity_boost: 0.80,
    style: 0.65,
    speed: 1.15,
    geminiEnvVar: 'GEMINI_VOICE_QPS',
    geminiVoice: 'Achird', // alt: Zubenelgenubi, Sadachbia
    geminiStyle: 'Hablá RÁPIDO, joven, cercano, súper expresivo y con mucha energía estilo YouTuber viral de Roblox, ritmo ágil de Shorts y sin pausas lentas. Leé exactamente el siguiente texto de corrido sin agregar palabras:',
    geminiTempo: 1.08,
    googleEnvVar: 'GOOGLE_TTS_VOICE_QPS',
    googleVoice: 'es-US-Neural2-C',
    googleLang: 'es-US',
    googleRate: 1.16,
    googlePitch: 1.0,
  },
  sabiasque: {
    envVar: 'ELEVENLABS_VOICE_ID_SABIASQUE',
    defaultVoiceId: 'onwK4e9ZLuTAKqWW03F9', // Daniel (alt: George JBFqnCBsd6RMkjVDRZzb)
    stability: 0.65,
    similarity_boost: 0.82,
    style: 0.20,
    speed: 1.12,
    geminiEnvVar: 'GEMINI_VOICE_SABIASQUE',
    geminiVoice: 'Charon', // alt: Zubenelgenubi
    geminiStyle: 'Hablá RÁPIDO, claro y con autoridad de presentador viral de curiosidades, tono informativo atrapante y remate seco directo, sin pausas largas. Leé exactamente el siguiente texto de corrido sin agregar palabras:',
    geminiTempo: 1.06,
    googleEnvVar: 'GOOGLE_TTS_VOICE_SABIASQUE',
    googleVoice: 'es-ES-Neural2-B',
    googleLang: 'es-ES',
    googleRate: 1.12,
    googlePitch: -1.0,
  },
};

fs.mkdirSync(AUDIO_DIR, { recursive: true });
fs.mkdirSync(TEMP_DIR, { recursive: true });
fs.mkdirSync(DATA_DIR, { recursive: true });

function normalizeToken(w) {
  return w.toLowerCase().replace(/[¡!¿?.,;:"]/g, '').trim();
}

// Re-attach clean Spanish punctuation onto TTS tokens without glued spaces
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

// Convert ElevenLabs character-level alignment into word-level { part, start, end } (ms)
function alignmentToWordSubs(alignment) {
  if (!alignment || !Array.isArray(alignment.characters)) return [];
  const chars = alignment.characters;
  const starts = alignment.character_start_times_seconds || [];
  const ends = alignment.character_end_times_seconds || [];

  const words = [];
  let buf = '';
  let wStart = null;
  let wEnd = null;

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (/\s/.test(ch)) {
      if (buf.trim()) {
        words.push({
          part: buf.trim(),
          start: Math.round((wStart ?? 0) * 1000),
          end: Math.round((wEnd ?? wStart ?? 0) * 1000),
        });
      }
      buf = '';
      wStart = null;
      wEnd = null;
    } else {
      if (wStart === null) wStart = Number(starts[i] ?? 0);
      wEnd = Number(ends[i] ?? wStart);
      buf += ch;
    }
  }
  if (buf.trim()) {
    words.push({
      part: buf.trim(),
      start: Math.round((wStart ?? 0) * 1000),
      end: Math.round((wEnd ?? wStart ?? 0) * 1000),
    });
  }
  return words;
}

async function synthesizeElevenLabs(text, voiceId, apiKey, mp3Path, subPath, voiceProfile = CHANNEL_VOICE_PROFILES.bruno) {
  const url = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(voiceId)}/with-timestamps`;
  const res = await fetch(url, {
    method: 'POST',
    headers: {
      'xi-api-key': apiKey,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      text,
      model_id: 'eleven_multilingual_v2',
      voice_settings: {
        stability: voiceProfile.stability,
        similarity_boost: voiceProfile.similarity_boost ?? 0.80,
        style: voiceProfile.style,
        use_speaker_boost: true,
        speed: voiceProfile.speed,
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`ElevenLabs HTTP ${res.status}: ${errText.slice(0, 220)}`);
  }

  const data = await res.json();
  if (!data.audio_base64) {
    throw new Error('ElevenLabs response missing audio_base64');
  }

  fs.writeFileSync(mp3Path, Buffer.from(data.audio_base64, 'base64'));
  const wordSubs = alignmentToWordSubs(data.alignment || data.normalized_alignment);
  fs.writeFileSync(subPath, JSON.stringify(wordSubs, null, 2));
}

function escapeSsml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function buildProportionalSubs(text, durationSec) {
  const tokens = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (tokens.length === 0) return [];
  const totalWeight = tokens.reduce((a, w) => a + Math.max(2, w.length), 0);
  let cursor = 0.04;
  const usable = Math.max(0.2, durationSec - 0.08);
  return tokens.map((word) => {
    const share = (Math.max(2, word.length) / totalWeight) * usable;
    const start = Math.round(cursor * 1000);
    cursor += share;
    const end = Math.round(cursor * 1000);
    return { part: word, start, end: Math.max(start + 70, end) };
  });
}

async function synthesizeGoogleCloudTts(text, voiceProfile, googleVoiceName, apiKey, mp3Path, subPath) {
  const tokens = String(text || '').trim().split(/\s+/).filter(Boolean);
  const langCode = (googleVoiceName || voiceProfile.googleVoice || 'es-US-Neural2-B').split('-').slice(0, 2).join('-');
  const ssml = `<speak>${tokens.map((w, i) => `<mark name="w${i}"/>${escapeSsml(w)}`).join(' ')}<mark name="wEnd"/></speak>`;

  const callApi = async (useSsml) => {
    const body = {
      input: useSsml ? { ssml } : { text },
      voice: { languageCode: langCode, name: googleVoiceName },
      audioConfig: {
        audioEncoding: 'MP3',
        speakingRate: voiceProfile.googleRate || 1.12,
        ...(useSsml ? { pitch: voiceProfile.googlePitch ?? 0 } : {}),
        effectsProfileId: ['headphone-class-device'],
      },
      ...(useSsml ? { enableTimePointing: ['SSML_MARK'] } : {}),
    };
    const res = await fetch(
      `https://texttospeech.googleapis.com/v1beta1/text:synthesize?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }
    );
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`GoogleTTS HTTP ${res.status}: ${errText.slice(0, 240)}`);
    }
    return res.json();
  };

  let data;
  let usedSsml = true;
  try {
    data = await callApi(true);
  } catch (err) {
    // Voices like Chirp3-HD don't support SSML/pitch; transparently retry with plain text
    if (/HTTP 400/.test(err.message) && /ssml|pitch|timepoint|unsupported/i.test(err.message)) {
      usedSsml = false;
      data = await callApi(false);
    } else {
      throw err;
    }
  }

  if (!data.audioContent) {
    throw new Error('GoogleTTS response missing audioContent');
  }

  fs.writeFileSync(mp3Path, Buffer.from(data.audioContent, 'base64'));

  if (usedSsml && Array.isArray(data.timepoints) && data.timepoints.length > 0) {
    const tpMap = new Map();
    for (const tp of data.timepoints) {
      tpMap.set(tp.markName, Number(tp.timeSeconds || 0));
    }
    const endSec = tpMap.get('wEnd') ?? ((tpMap.get(`w${tokens.length - 1}`) ?? 0) + 0.35);
    const wordSubs = tokens.map((w, i) => {
      const st = tpMap.get(`w${i}`) ?? 0;
      const en = i + 1 < tokens.length ? (tpMap.get(`w${i + 1}`) ?? st + 0.22) : endSec;
      const startMs = Math.round(st * 1000);
      const endMs = Math.max(startMs + 70, Math.round(en * 1000));
      return { part: w, start: startMs, end: endMs };
    });
    fs.writeFileSync(subPath, JSON.stringify(wordSubs, null, 2));
  } else {
    // Estimate word timing proportionally (recalibrated once WAV is decoded)
    const approxDur = Math.max(1.2, tokens.length / 2.9);
    fs.writeFileSync(subPath, JSON.stringify(buildProportionalSubs(text, approxDur), null, 2));
  }
}

function writeMonoPcmWav(filePath, pcmBuf, sampleRate = 24000) {
  const header = Buffer.alloc(44);
  header.write('RIFF', 0);
  header.writeUInt32LE(36 + pcmBuf.length, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(1, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(sampleRate * 2, 28);
  header.writeUInt16LE(2, 32);
  header.writeUInt16LE(16, 34);
  header.write('data', 36);
  header.writeUInt32LE(pcmBuf.length, 40);
  fs.writeFileSync(filePath, Buffer.concat([header, pcmBuf]));
}

function buildActiveSpeechSubs(text, pcmMono24k, sampleRate = 24000, tempo = 1.0) {
  const totalSamples = Math.floor(pcmMono24k.length / 2);
  const win = Math.floor(0.01 * sampleRate);
  const numWins = Math.ceil(totalSamples / win);
  let firstWin = 0;
  let lastWin = Math.max(0, numWins - 1);
  const active = new Uint8Array(numWins);
  for (let w = 0; w < numWins; w++) {
    const s0 = w * win;
    const s1 = Math.min(totalSamples, s0 + win);
    let sum = 0;
    for (let s = s0; s < s1; s++) {
      const v = pcmMono24k.readInt16LE(s * 2) / 32768;
      sum += v * v;
    }
    if (Math.sqrt(sum / Math.max(1, s1 - s0)) >= 0.012) active[w] = 1;
  }
  while (firstWin < numWins && !active[firstWin]) firstWin++;
  while (lastWin > firstWin && !active[lastWin]) lastWin--;
  if (firstWin >= lastWin) {
    firstWin = 0;
    lastWin = Math.max(1, numWins - 1);
  }
  const startSec = (firstWin * 0.01) / tempo;
  const endSec = ((lastWin + 1) * 0.01) / tempo;
  const usable = Math.max(0.25, endSec - startSec);
  const tokens = String(text || '').trim().split(/\s+/).filter(Boolean);
  const weights = tokens.map((w) => {
    const base = Math.max(2, w.replace(/[¡!¿?.,;:"]/g, '').length);
    const pauseBonus = /[.!?…]$/.test(w) ? 2.6 : /[,;:]$/.test(w) ? 1.5 : 0;
    return base + pauseBonus;
  });
  const totalWeight = weights.reduce((a, b) => a + b, 0) || 1;
  let cursor = startSec;
  return tokens.map((word, idx) => {
    const dur = (weights[idx] / totalWeight) * usable;
    const st = Math.round(cursor * 1000);
    cursor += dur;
    const en = Math.max(st + 70, Math.round(cursor * 1000));
    return { part: word, start: st, end: en };
  });
}

async function synthesizeGeminiTts(text, voiceProfile, geminiVoiceName, apiKey, mp3Path, subPath) {
  const model = (process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts').trim();
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const prompt = `${voiceProfile.geminiStyle || 'Leé en español de forma natural:'}\n\n${text}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName: geminiVoiceName },
          },
        },
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`GeminiTTS HTTP ${res.status}: ${errText.slice(0, 260)}`);
  }

  const data = await res.json();
  const inline = data.candidates?.[0]?.content?.parts?.[0]?.inlineData;
  if (!inline || !inline.data) {
    throw new Error('GeminiTTS response missing inlineData audio');
  }

  const rateMatch = String(inline.mimeType || '').match(/rate=(\d+)/);
  const srcRate = rateMatch ? Number(rateMatch[1]) : 24000;
  const pcmBuf = Buffer.from(inline.data, 'base64');
  const rawWavPath = `${mp3Path}.raw.wav`;
  writeMonoPcmWav(rawWavPath, pcmBuf, srcRate);

  const tempo = Number(voiceProfile.geminiTempo || 1.08);
  try {
    execFileSync(
      FFMPEG,
      [
        '-y',
        '-i', rawWavPath,
        '-filter:a', `atempo=${tempo}`,
        '-ar', '24000',
        '-ac', '1',
        '-b:a', '128k',
        mp3Path,
      ],
      { stdio: 'ignore' }
    );
  } catch {
    // Fallback if minimal ffmpeg lacks mp3 encoder/atempo: store clean WAV directly at mp3Path (ffmpeg decodes by header)
    fs.copyFileSync(rawWavPath, mp3Path);
  } finally {
    if (fs.existsSync(rawWavPath)) fs.unlinkSync(rawWavPath);
  }

  const wordSubs = buildActiveSpeechSubs(text, pcmBuf, srcRate, tempo);
  fs.writeFileSync(subPath, JSON.stringify(wordSubs, null, 2));
}

/**
 * Generates the ENTIRE episode in 1 SINGLE Gemini 2.5 Flash TTS request!
 * Uses only 1 API call per video (3 calls/day across all 3 channels -> fits 100% inside Gemini's free daily quota!).
 */
async function synthesizeGeminiFullEpisode(story, channel, voiceProfile, geminiVoiceName, apiKey) {
  const fullScript = story.scenes.map((s) => String(s.text || '').trim()).join('\n');
  const fullWavPath = path.join(TEMP_DIR, `${story.slug}_gemini_full.wav`);
  const fullMetaPath = `${fullWavPath}.txt`;
  const model = (process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts').trim();
  const cacheKey = `gemfull-v1|${model}|${channel}|${geminiVoiceName}|${story.slug}|${fullScript}`;

  const isCached =
    fs.existsSync(fullWavPath) &&
    fs.existsSync(fullMetaPath) &&
    fs.statSync(fullWavPath).size > 2048 &&
    fs.readFileSync(fullMetaPath, 'utf8') === cacheKey;

  if (!isCached) {
    console.log(`Synthesizing FULL EPISODE in 1 single Gemini TTS request (${geminiVoiceName} | ${story.scenes.length} scenes)...`);
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const prompt = `${voiceProfile.geminiStyle}\n\n${fullScript}`;

    let data = null;
    for (let attempt = 1; attempt <= 4; attempt++) {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: { prebuiltVoiceConfig: { voiceName: geminiVoiceName } },
            },
          },
        }),
      });
      if (res.status === 429 && attempt < 4) {
        console.warn(`  [!] Gemini TTS rate limit (429). Esperando 22s (intento ${attempt}/3)...`);
        await new Promise((r) => setTimeout(r, 22000));
        continue;
      }
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`GeminiTTS HTTP ${res.status}: ${errText.slice(0, 260)}`);
      }
      data = await res.json();
      break;
    }

    const inline = data?.candidates?.[0]?.content?.parts?.[0]?.inlineData;
    if (!inline || !inline.data) {
      throw new Error('GeminiTTS full-episode response missing inlineData audio');
    }
    const rateMatch = String(inline.mimeType || '').match(/rate=(\d+)/);
    const srcRate = rateMatch ? Number(rateMatch[1]) : 24000;
    const pcmBuf = Buffer.from(inline.data, 'base64');
    writeMonoPcmWav(fullWavPath, pcmBuf, srcRate);
    fs.writeFileSync(fullMetaPath, cacheKey);
  } else {
    console.log(`Cached FULL EPISODE Gemini TTS (${geminiVoiceName})`);
  }

  // Decode 24kHz mono WAV -> 44.1kHz stereo WAV via ffmpeg
  const stereoWavPath = path.join(TEMP_DIR, `${story.slug}_gemini_44k.wav`);
  execFileSync(FFMPEG, [
    '-y', '-i', fullWavPath,
    '-ar', String(SAMPLE_RATE),
    '-ac', '2',
    '-sample_fmt', 's16',
    stereoWavPath,
  ], { stdio: 'ignore' });

  const rawPcm = readWavDataChunk(fs.readFileSync(stereoWavPath));
  const compacted = compactSilencePcm(rawPcm, []);
  const spokenSec = compacted.samples / SAMPLE_RATE;

  const isSabiasQue = channel === 'sabiasque';
  const isQps = channel === 'qps';
  const leadPadSamples = Math.floor(0.04 * SAMPLE_RATE);
  const leadSec = leadPadSamples / SAMPLE_RATE;

  let tailGapSec = 0.6;
  if (story.choice) {
    tailGapSec = Math.max(1.2, Math.min(3.4, 38.5 - (leadSec + spokenSec)));
  } else if (isSabiasQue) {
    tailGapSec = Math.max(0.6, Math.min(2.8, 19.6 - (leadSec + spokenSec)));
  } else if (isQps) {
    tailGapSec = Math.max(0.35, Math.min(2.4, 39.2 - (leadSec + spokenSec)));
  } else {
    tailGapSec = Math.max(0.5, Math.min(3.0, 38.5 - (leadSec + spokenSec)));
  }
  const tailSamples = Math.floor(tailGapSec * SAMPLE_RATE);

  const pcmChunks = [
    Buffer.alloc(leadPadSamples * BYTES_PER_FRAME),
    compacted.pcm,
    Buffer.alloc(tailSamples * BYTES_PER_FRAME),
  ];
  const totalSamples = leadPadSamples + compacted.samples + tailSamples;

  // Distribute word & scene timestamps across exact active speech window by character/punctuation weight
  const allWordEntries = [];
  for (let i = 0; i < story.scenes.length; i++) {
    const sc = story.scenes[i];
    const tokens = String(sc.text || '').trim().split(/\s+/).filter(Boolean);
    tokens.forEach((word, idx) => {
      const cleanLen = Math.max(2, word.replace(/[¡!¿?.,;:"]/g, '').length);
      const isLastInScene = idx === tokens.length - 1;
      const pauseBonus = /[.!?…]$/.test(word) ? 2.8 : /[,;:]$/.test(word) ? 1.5 : isLastInScene ? 1.2 : 0;
      allWordEntries.push({ sceneIdx: i, sceneId: sc.id, word, weight: cleanLen + pauseBonus });
    });
  }
  const totalWeight = allWordEntries.reduce((a, w) => a + w.weight, 0) || 1;

  const wordTimestamps = [];
  const sceneBounds = story.scenes.map(() => ({ startSec: null, endSec: null }));
  let cursorSec = leadSec;

  for (const item of allWordEntries) {
    const dur = (item.weight / totalWeight) * spokenSec;
    const wStart = cursorSec;
    cursorSec += dur;
    const wEnd = Math.max(wStart + 0.08, cursorSec);

    if (sceneBounds[item.sceneIdx].startSec === null) sceneBounds[item.sceneIdx].startSec = wStart;
    sceneBounds[item.sceneIdx].endSec = wEnd;

    wordTimestamps.push({
      index: wordTimestamps.length,
      word: item.word,
      sceneId: item.sceneId,
      startSec: Number(wStart.toFixed(3)),
      endSec: Number(wEnd.toFixed(3)),
      startFrame: Math.round(wStart * FPS),
      endFrame: Math.max(Math.round(wStart * FPS) + 2, Math.round(wEnd * FPS)),
    });
  }

  const timelineScenes = story.scenes.map((scene, i) => {
    const isLast = i === story.scenes.length - 1;
    const sStart = i === 0 ? 0 : (sceneBounds[i].startSec ?? leadSec);
    const sEnd = isLast ? (totalSamples / SAMPLE_RATE) : (sceneBounds[i].endSec ?? sStart + 1.5);
    return {
      index: i,
      id: scene.id,
      beat: scene.beat,
      mood: scene.mood || defaultMoodForBeat(scene.beat),
      camera: scene.camera,
      cameraPreset: scene.cameraPreset || null,
      env: scene.env,
      prop: scene.prop || null,
      props: scene.props || [],
      hud: scene.hud || {},
      chatBubble: scene.chatBubble || null,
      worldRule: scene.worldRule || null,
      sfx: normalizeSfxList(scene.sfx),
      text: scene.text,
      actors: scene.actors,
      startSec: Number(sStart.toFixed(3)),
      endSec: Number(sEnd.toFixed(3)),
      durationSec: Number((sEnd - sStart).toFixed(3)),
      startFrame: i === 0 ? 0 : Math.round(sStart * FPS),
      endFrame: Math.round(sEnd * FPS),
    };
  });

  return { pcmChunks, currentSamples: totalSamples, timelineScenes, wordTimestamps };
}

async function synthesizeEdgeTts(text, storyVoice, mp3Path) {
  const name = (storyVoice && storyVoice.name) || 'es-AR-TomasNeural';
  const tts = new EdgeTTS({
    voice: name,
    lang: name.split('-').slice(0, 2).join('-') || 'es-AR',
    outputFormat: 'audio-24khz-96kbitrate-mono-mp3',
    saveSubtitles: true,
    rate: (storyVoice && storyVoice.rate) || '+10%',
    pitch: (storyVoice && storyVoice.pitch) || '-2Hz',
    timeout: 25000,
  });
  await tts.ttsPromise(text, mp3Path);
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
 * Sample-accurate silence trimmer & internal >60ms pause compactor.
 * - Strips leading/trailing silence using 10ms RMS windows (keeps <= 10ms pre + 20ms post).
 * - Compresses any internal silent gap > 60ms down to 30ms.
 * - Keeps inter-phrase silence <= 50ms (< 60ms) for fast viral retention.
 */
function compactSilencePcm(pcmBuffer, wordSubs) {
  const totalSamples = Math.floor(pcmBuffer.length / BYTES_PER_FRAME);
  const winSamples = Math.floor(0.01 * SAMPLE_RATE); // 10ms = 441 samples
  const numWins = Math.ceil(totalSamples / winSamples);
  const RMS_THRESHOLD = 0.012;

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

  if (firstActive >= lastActive && wordSubs.length > 0) {
    firstActive = Math.max(0, Math.floor(wordSubs[0].start / 10) - 1);
    lastActive = Math.min(numWins - 1, Math.ceil(wordSubs[wordSubs.length - 1].end / 10) + 1);
  }

  const startWin = Math.max(0, firstActive - 1);
  const endWin = Math.min(numWins - 1, lastActive + 2);

  // Compress internal silent gaps > 60ms (6 windows) down to 30ms (3 windows)
  const keepWin = new Uint8Array(numWins);
  let idx = startWin;
  while (idx <= endWin) {
    if (activeWin[idx]) {
      keepWin[idx] = 1;
      idx++;
    } else {
      let runEnd = idx;
      while (runEnd <= endWin && !activeWin[runEnd]) runEnd++;
      if (runEnd - idx > 6) {
        keepWin[idx] = 1;
        keepWin[idx + 1] = 1;
        keepWin[runEnd - 1] = 1;
      } else {
        for (let k = idx; k < runEnd; k++) keepWin[k] = 1;
      }
      idx = runEnd;
    }
  }

  const winNewSampleStart = new Int32Array(numWins + 1);
  const keptSlices = [];
  let accSamples = 0;

  for (let w = 0; w < numWins; w++) {
    winNewSampleStart[w] = accSamples;
    if (keepWin[w]) {
      const s0 = w * winSamples;
      const s1 = Math.min(totalSamples, s0 + winSamples);
      keptSlices.push(Buffer.from(pcmBuffer.subarray(s0 * BYTES_PER_FRAME, s1 * BYTES_PER_FRAME)));
      accSamples += (s1 - s0);
    }
  }
  winNewSampleStart[numWins] = accSamples;

  const outPcm = Buffer.concat(keptSlices);

  const fadeSamples = Math.min(Math.floor(0.008 * SAMPLE_RATE), Math.floor(accSamples / 4));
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

  return { pcm: outPcm, samples: accSamples, mapMsToNewSec };
}

function normalizeSfxList(sfx) {
  if (!sfx) return [];
  if (Array.isArray(sfx)) return sfx.filter(Boolean);
  return [sfx];
}

function defaultMoodForBeat(beat) {
  if (beat === 'gancho' || beat === 'intro') return 'curious';
  if (beat === 'giro' || beat === 'decision' || beat === 'climax') return 'twist';
  return 'tension';
}

function buildPublishMeta(story, totalDurationSec) {
  const DEFAULT_TAGS = ['#Shorts', '#ReglasDeSupervivencia', '#HistoriaInteractiva', '#Suspenso', '#Animacion2D'];
  const pub = story.publish || {};

  let youtubeTitle = String(pub.youtubeTitle || '').trim();
  if (!youtubeTitle) {
    youtubeTitle = `¿Qué hace Bruno? A o B · ${story.title} #Shorts`;
  }
  if (!/#Shorts\b/i.test(youtubeTitle)) {
    youtubeTitle = `${youtubeTitle} #Shorts`;
  }
  if (youtubeTitle.length > 60) {
    const suffix = ' #Shorts';
    const stripped = youtubeTitle.replace(/\s*#Shorts\b/gi, '').trim();
    youtubeTitle = `${stripped.slice(0, 60 - suffix.length - 1).trim()}…${suffix}`;
  }

  const socialCaption = String(
    pub.socialCaption ||
    `${story.title}. Comentá A o B para decidir cómo sigue la historia mañana.`
  ).trim();

  const rawTags = Array.isArray(pub.hashtags) && pub.hashtags.length > 0 ? pub.hashtags : DEFAULT_TAGS;
  const normalizedTags = [];
  for (const tag of [...rawTags, ...DEFAULT_TAGS]) {
    const clean = `#${String(tag).trim().replace(/^#+/, '').replace(/\s+/g, '')}`;
    if (clean.length > 1 && !normalizedTags.some((t) => t.toLowerCase() === clean.toLowerCase())) {
      normalizedTags.push(clean);
    }
    if (normalizedTags.length === 5) break;
  }

  const channel = story.channel || (story.sabiasque ? 'sabiasque' : story.simulation ? 'qps' : 'bruno');
  const videoPath =
    channel === 'sabiasque'
      ? `out/sabiasque/${story.slug}.mp4`
      : channel === 'qps'
        ? `out/qps/${story.slug}.mp4`
        : `out/${story.slug}.mp4`;

  return {
    channel,
    storySlug: story.slug,
    storyTitle: story.title,
    seasonId: story.seasonId || null,
    seasonSlug: story.seasonSlug || null,
    seasonTitle: story.seasonTitle || null,
    episodeNumber: story.episodeNumber || null,
    isSeasonFinale: Boolean(story.isSeasonFinale),
    videoPath,
    durationSec: totalDurationSec,
    youtubeTitle,
    socialCaption,
    autoComment: pub.autoComment || null,
    hashtags: normalizedTags,
    choice: story.choice || null,
    generatedAt: new Date().toISOString(),
  };
}

async function main() {
  const channelFlag = process.argv.find((a) => a.startsWith('--channel='));
  const channel = channelFlag
    ? channelFlag.slice('--channel='.length).trim().toLowerCase()
    : (STORY.channel || (STORY.sabiasque ? 'sabiasque' : STORY.simulation ? 'qps' : 'bruno'));
  const isQps = channel === 'qps';
  const isSabiasQue = channel === 'sabiasque';
  const voiceProfile = CHANNEL_VOICE_PROFILES[channel] || CHANNEL_VOICE_PROFILES.bruno;
  const elevenSpeed = voiceProfile.speed;

  const cliChoice = parseChoiceArg();
  const campaign = !isQps && !isSabiasQue && cliChoice ? applyChoiceToCampaign(cliChoice, STORY) : loadCampaignState();
  if (isSabiasQue) {
    console.log(`Channel: ¿Sabías Que...? (sabiasque) | Ep.${STORY.episodeNumber || 1} | ElevenLabs speed: ${elevenSpeed} (stability:${voiceProfile.stability}, style:${voiceProfile.style})`);
  } else if (isQps) {
    console.log(`Channel: ¿Qué Pasaría Si...? (qps) | Ep.${STORY.episodeNumber || 1} | ElevenLabs speed: ${elevenSpeed} (stability:${voiceProfile.stability}, style:${voiceProfile.style})`);
  } else {
    console.log(`Campaign: ${campaign.seriesTitle} | ${campaign.seasonId} "${campaign.seasonTitle}" | Ep.${campaign.episodeNumber} | prevChoice: ${campaign.previousChoice ?? 'none'}`);
  }

  const validation = validateStory(STORY);
  validation.warnings.forEach((w) => console.warn(`[!] ${w}`));
  if (!validation.ok) {
    validation.errors.forEach((e) => console.error(`[X] ${e}`));
    throw new Error('Story validation failed. Fix src/story/current-story.mjs before generating voiceover.');
  }

  const ttsProviderPref = (process.env.TTS_PROVIDER || 'auto').trim().toLowerCase();
  const geminiApiKey = (process.env.GEMINI_API_KEY || '').trim();
  const geminiVoiceName = (process.env[voiceProfile.geminiEnvVar] || voiceProfile.geminiVoice || 'Fenrir').trim();
  const googleTtsKey = (process.env.GOOGLE_TTS_API_KEY || '').trim();
  const googleVoiceName = (process.env[voiceProfile.googleEnvVar] || voiceProfile.googleVoice || 'es-US-Neural2-B').trim();
  const elevenLabsKey = (process.env.ELEVENLABS_API_KEY || '').trim();
  let elevenVoiceId = (
    process.env[voiceProfile.envVar] ||
    voiceProfile.defaultVoiceId ||
    process.env.ELEVENLABS_VOICE_ID ||
    DEFAULT_ELEVENLABS_VOICE_ID
  ).trim();
  const edgeVoiceName = (STORY.voice && STORY.voice.name) || 'es-AR-TomasNeural';

  let elevenValid = Boolean(elevenLabsKey);
  if (elevenValid && !elevenLabsKey.startsWith('sk_')) {
    console.warn(
      `[!] ELEVENLABS_API_KEY no empieza con "sk_" (parece ser un Key ID en vez del secreto).`
    );
    elevenValid = false;
  }

  // Active engine selection:
  // - TTS_PROVIDER=gemini -> Gemini 2.5 Flash TTS directly (FREE, no credit card, Chirp3 HD voices!)
  // - TTS_PROVIDER=google -> Google Cloud TTS directly (1M free Neural2 chars/month)
  // - TTS_PROVIDER=auto (default) -> ElevenLabs first while credits remain -> automatic fallback to Gemini TTS -> Google Cloud TTS -> Edge TTS
  let activeEngine = 'edge-tts';
  if (ttsProviderPref === 'gemini' && geminiApiKey) {
    activeEngine = 'gemini-tts';
  } else if (ttsProviderPref === 'google' && googleTtsKey) {
    activeEngine = 'google-tts';
  } else if (ttsProviderPref === 'edge') {
    activeEngine = 'edge-tts';
  } else if (elevenValid) {
    activeEngine = 'elevenlabs';
  } else if (geminiApiKey) {
    activeEngine = 'gemini-tts';
  } else if (googleTtsKey) {
    activeEngine = 'google-tts';
  }

  console.log(
    activeEngine === 'gemini-tts'
      ? `TTS Engine: Gemini 2.5 Flash TTS (voice: ${geminiVoiceName} | tempo: ${voiceProfile.geminiTempo}x | FREE no-card)`
      : activeEngine === 'google-tts'
        ? `TTS Engine: Google Cloud TTS (${googleVoiceName} | rate:${voiceProfile.googleRate} | pitch:${voiceProfile.googlePitch}st | SSML timestamps)`
        : activeEngine === 'elevenlabs'
          ? `TTS Engine: ElevenLabs (eleven_multilingual_v2 /with-timestamps | voice: ${elevenVoiceId}${geminiApiKey ? ` | respaldo: Gemini TTS ${geminiVoiceName}` : googleTtsKey ? ` | respaldo: Google Cloud TTS ${googleVoiceName}` : ''})`
          : `TTS Engine: node-edge-tts fallback (${edgeVoiceName}; cargá GEMINI_API_KEY o ELEVENLABS_API_KEY en .env)`
  );

  let pcmChunks = [];
  let timelineScenes = [];
  let wordTimestamps = [];
  let currentSamples = Math.floor(0.04 * SAMPLE_RATE);

  // Fast 1-request full-episode path when starting directly on Gemini 2.5 Flash TTS
  let usedSingleRequestGemini = false;
  if (activeEngine === 'gemini-tts') {
    try {
      const fullRes = await synthesizeGeminiFullEpisode(STORY, channel, voiceProfile, geminiVoiceName, geminiApiKey);
      pcmChunks = fullRes.pcmChunks;
      currentSamples = fullRes.currentSamples;
      timelineScenes = fullRes.timelineScenes;
      wordTimestamps = fullRes.wordTimestamps;
      usedSingleRequestGemini = true;
    } catch (err) {
      console.warn(`  [!] Gemini TTS full-episode falló (${err.message}). Cambiando a respaldo...`);
      activeEngine = googleTtsKey ? 'google-tts' : 'edge-tts';
    }
  }

  if (!usedSingleRequestGemini) {
    pcmChunks.push(Buffer.alloc(currentSamples * BYTES_PER_FRAME));
  }

  for (let i = 0; !usedSingleRequestGemini && i < STORY.scenes.length; i++) {
    const scene = STORY.scenes[i];
    const mp3Path = path.join(TEMP_DIR, `${STORY.slug}_${scene.id}.mp3`);
    const subPath = `${mp3Path}.json`;
    const wavPath = path.join(TEMP_DIR, `${STORY.slug}_${scene.id}.wav`);
    const metaPath = `${mp3Path}.txt`;

    const profileSig = `st${Math.round(voiceProfile.stability * 100)}-sy${Math.round(voiceProfile.style * 100)}-s${Math.round(elevenSpeed * 100)}`;
    const geminiSig = `${geminiVoiceName}-t${Math.round((voiceProfile.geminiTempo || 1.08) * 100)}`;
    const googleSig = `${googleVoiceName}-r${Math.round((voiceProfile.googleRate || 1.12) * 100)}-p${voiceProfile.googlePitch ?? 0}`;
    const cacheKeyFor = (eng, vId = elevenVoiceId) =>
      eng === 'gemini-tts'
        ? `gemtts-${channel}-${geminiSig}|${STORY.slug}|${scene.text}`
        : eng === 'google-tts'
          ? `gtts-${channel}-${googleSig}|${STORY.slug}|${scene.text}`
          : eng === 'elevenlabs'
            ? `el-${channel}-${profileSig}|eleven_multilingual_v2|${vId}|${STORY.slug}|${scene.text}`
            : `edge-single|${edgeVoiceName}|${(STORY.voice && STORY.voice.rate) || '+10%'}|${STORY.slug}|${scene.text}`;

    const cacheKey = cacheKeyFor(activeEngine);

    const isCached =
      fs.existsSync(mp3Path) &&
      fs.existsSync(subPath) &&
      fs.existsSync(metaPath) &&
      fs.statSync(mp3Path).size > 256 &&
      fs.readFileSync(metaPath, 'utf8') === cacheKey;

    if (!isCached) {
      console.log(`Synthesizing [${scene.id}] (${i + 1}/${STORY.scenes.length}) [${activeEngine}]: "${scene.text}"`);
      for (let attempt = 1; attempt <= 6; attempt++) {
        try {
          if (activeEngine === 'gemini-tts') {
            await synthesizeGeminiTts(scene.text, voiceProfile, geminiVoiceName, geminiApiKey, mp3Path, subPath);
          } else if (activeEngine === 'google-tts') {
            await synthesizeGoogleCloudTts(scene.text, voiceProfile, googleVoiceName, googleTtsKey, mp3Path, subPath);
          } else if (activeEngine === 'elevenlabs') {
            await synthesizeElevenLabs(scene.text, elevenVoiceId, elevenLabsKey, mp3Path, subPath, voiceProfile);
          } else {
            await synthesizeEdgeTts(scene.text, STORY.voice, mp3Path);
          }
          fs.writeFileSync(metaPath, cacheKeyFor(activeEngine));
          await new Promise((r) => setTimeout(r, activeEngine === 'gemini-tts' ? 2200 : activeEngine === 'edge-tts' ? 750 : 180));
          break;
        } catch (err) {
          const isLibraryPaidOnly = activeEngine === 'elevenlabs' && /HTTP 402/.test(err.message) && /paid_plan_required|library voices/i.test(err.message);
          if (isLibraryPaidOnly && elevenVoiceId !== (voiceProfile.defaultVoiceId || DEFAULT_ELEVENLABS_VOICE_ID)) {
            console.warn(
              `  [!] La voz "${elevenVoiceId}" requiere plan pago en ElevenLabs. Cambiando a voz premade gratuita (${voiceProfile.defaultVoiceId || DEFAULT_ELEVENLABS_VOICE_ID})...`
            );
            elevenVoiceId = voiceProfile.defaultVoiceId || DEFAULT_ELEVENLABS_VOICE_ID;
            await synthesizeElevenLabs(scene.text, elevenVoiceId, elevenLabsKey, mp3Path, subPath, voiceProfile);
            fs.writeFileSync(metaPath, cacheKeyFor('elevenlabs', elevenVoiceId));
            await new Promise((r) => setTimeout(r, 180));
            break;
          }
          const isElevenQuotaOrAuth =
            activeEngine === 'elevenlabs' &&
            (/HTTP (400|401|402|403)/.test(err.message) || /quota_exceeded|detected_unusual_activity/i.test(err.message));
          if (isElevenQuotaOrAuth) {
            if (geminiApiKey && i === 0) {
              console.warn(`  [!] ElevenLabs no disponible (${err.message}). Cambiando a Gemini 2.5 Flash TTS (1 solo pedido para todo el episodio: ${geminiVoiceName})...`);
              try {
                activeEngine = 'gemini-tts';
                const fullRes = await synthesizeGeminiFullEpisode(STORY, channel, voiceProfile, geminiVoiceName, geminiApiKey);
                pcmChunks = fullRes.pcmChunks;
                currentSamples = fullRes.currentSamples;
                timelineScenes = fullRes.timelineScenes;
                wordTimestamps = fullRes.wordTimestamps;
                usedSingleRequestGemini = true;
                break;
              } catch (gErr) {
                console.warn(`  [!] Gemini TTS también falló (${gErr.message}). Bajando a siguiente respaldo...`);
              }
            }
            if (geminiApiKey && !usedSingleRequestGemini) {
              console.warn(`  [!] ElevenLabs no disponible (${err.message}). Cambiando automáticamente a Gemini 2.5 Flash TTS (${geminiVoiceName})...`);
              activeEngine = 'gemini-tts';
              await synthesizeGeminiTts(scene.text, voiceProfile, geminiVoiceName, geminiApiKey, mp3Path, subPath);
              fs.writeFileSync(metaPath, cacheKeyFor('gemini-tts'));
              await new Promise((r) => setTimeout(r, 2200));
              break;
            }
            if (googleTtsKey) {
              console.warn(`  [!] ElevenLabs no disponible (${err.message}). Cambiando automáticamente a Google Cloud TTS (${googleVoiceName})...`);
              activeEngine = 'google-tts';
              await synthesizeGoogleCloudTts(scene.text, voiceProfile, googleVoiceName, googleTtsKey, mp3Path, subPath);
              fs.writeFileSync(metaPath, cacheKeyFor('google-tts'));
              break;
            }
            console.warn(`  [!] ElevenLabs no disponible (${err.message}). Cambiando automáticamente a node-edge-tts (${edgeVoiceName})...`);
            activeEngine = 'edge-tts';
            await synthesizeEdgeTts(scene.text, STORY.voice, mp3Path);
            fs.writeFileSync(metaPath, cacheKeyFor('edge-tts'));
            break;
          }
          const isGeminiRateLimit = activeEngine === 'gemini-tts' && /HTTP 429/.test(err.message);
          if (isGeminiRateLimit && attempt < 6) {
            const waitMs = 22000;
            console.warn(`  [!] Gemini TTS rate limit (429) en [${scene.id}]. Esperando ${waitMs / 1000}s (intento ${attempt}/5)...`);
            await new Promise((r) => setTimeout(r, waitMs));
            continue;
          }
          const isGeminiFatal = activeEngine === 'gemini-tts' && (/HTTP (400|401|403)/.test(err.message) || (isGeminiRateLimit && attempt === 6));
          if (isGeminiFatal) {
            console.warn(`  [!] Gemini TTS falló (${err.message}). Cambiando a node-edge-tts (${edgeVoiceName})...`);
            activeEngine = 'edge-tts';
            await synthesizeEdgeTts(scene.text, STORY.voice, mp3Path);
            fs.writeFileSync(metaPath, cacheKeyFor('edge-tts'));
            break;
          }
          const isGoogleAuthError = activeEngine === 'google-tts' && /HTTP (400|401|403)/.test(err.message);
          if (isGoogleAuthError) {
            console.warn(`  [!] Google Cloud TTS rechazó la clave (${err.message}). Cambiando a node-edge-tts (${edgeVoiceName})...`);
            activeEngine = 'edge-tts';
            await synthesizeEdgeTts(scene.text, STORY.voice, mp3Path);
            fs.writeFileSync(metaPath, cacheKeyFor('edge-tts'));
            break;
          }
          if (attempt === 6) throw err;
          const waitMs = attempt * 2500;
          console.warn(`  Retry ${attempt}/5 on [${scene.id}] after ${waitMs}ms (${err.message})...`);
          await new Promise((r) => setTimeout(r, waitMs));
        }
      }
    } else {
      console.log(`Cached [${scene.id}] (${i + 1}/${STORY.scenes.length}) [${activeEngine}]`);
    }

    if (usedSingleRequestGemini) break;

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
    // Inter-phrase silence strictly <= 50ms (< 60ms).
    // On final scene with ChoiceOverlay (3.2s), keep a tight 1.0-1.8s freeze tail so viewers loop while voting!
    const isLast = i === STORY.scenes.length - 1;
    let tailGapSec = 0.02;
    if (isLast) {
      const currentTotalSec = (currentSamples + samples) / SAMPLE_RATE;
      if (STORY.choice) {
        tailGapSec = Math.max(1.0, Math.min(3.2, 38.5 - currentTotalSec));
      } else if (isSabiasQue) {
        // Snappy comedic impact hold targeting 18-22s total
        tailGapSec = Math.max(0.55, Math.min(2.6, 19.6 - currentTotalSec));
      } else if (isQps) {
        // Tight seamless loop for QPS targeting 38.5–43.5s
        tailGapSec = Math.max(0.25, Math.min(2.2, 39.2 - currentTotalSec));
      } else {
        tailGapSec = Math.max(0.5, Math.min(3.0, 38.5 - currentTotalSec));
      }
    }
    const tailGapSamples = Math.floor(tailGapSec * SAMPLE_RATE);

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
      mood: scene.mood || defaultMoodForBeat(scene.beat),
      camera: scene.camera,
      cameraPreset: scene.cameraPreset || null,
      env: scene.env,
      prop: scene.prop || null,
      props: scene.props || [],
      hud: scene.hud || {},
      chatBubble: scene.chatBubble || null,
      worldRule: scene.worldRule || null,
      sfx: normalizeSfxList(scene.sfx),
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

  for (let i = 0; i < timelineScenes.length - 1; i++) {
    timelineScenes[i].endFrame = timelineScenes[i + 1].startFrame;
  }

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

  const choiceDurationSec = STORY.choice ? Number(STORY.choice.durationSec || 3.2) : 0;
  const choiceDurationFrames = Math.round(choiceDurationSec * FPS);
  const choiceStartFrame = STORY.choice ? Math.max(0, totalFrames - choiceDurationFrames) : null;
  const choiceStartSec = STORY.choice ? Number((choiceStartFrame / FPS).toFixed(3)) : null;

  const outVoicePath = path.join(AUDIO_DIR, 'voiceover.wav');
  writeMasterWav(outVoicePath, pcmChunks);

  const timeline = {
    channel,
    visualTheme: STORY.visualTheme || (isSabiasQue ? 'sabiasque-3d' : isQps ? 'roblox' : '2.5d-bruno'),
    worldRule: STORY.worldRule || null,
    outputSubdir: isSabiasQue ? 'sabiasque' : isQps ? 'qps' : '',
    storySlug: STORY.slug,
    storyTitle: STORY.title,
    series: STORY.series || (isSabiasQue ? '¿Sabías Que...?' : isQps ? '¿Qué Pasaría Si...?' : campaign.seriesTitle),
    seasonId: isQps || isSabiasQue ? null : (STORY.seasonId || campaign.seasonId),
    seasonTitle: isQps || isSabiasQue ? null : (STORY.seasonTitle || campaign.seasonTitle),
    episodeNumber: STORY.episodeNumber || (isQps || isSabiasQue ? 1 : campaign.episodeNumber),
    previousChoice: isQps || isSabiasQue ? null : (campaign.previousChoice ?? null),
    niche: STORY.niche || null,
    protagonist: STORY.protagonist || 'bruno',
    deal: STORY.deal || null,
    simulation: STORY.simulation || null,
    sabiasque: STORY.sabiasque || null,
    choice: STORY.choice
      ? {
          ...STORY.choice,
          durationSec: choiceDurationSec,
          startSec: choiceStartSec,
          startFrame: choiceStartFrame,
          durationInFrames: choiceDurationFrames,
        }
      : null,
    ttsEngine: activeEngine,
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

  const publishMeta = buildPublishMeta(STORY, totalDurationSec);
  const publishMetaPath = path.join(DATA_DIR, 'publish-meta.json');
  fs.writeFileSync(publishMetaPath, JSON.stringify(publishMeta, null, 2));

  console.log(`\nVoiceover ready (${timeline.ttsEngine})! Total: ${totalDurationSec}s (${totalFrames} frames @ ${FPS}fps)`);
  if (timeline.choice) {
    console.log(`ChoiceOverlay active last ${choiceDurationSec}s -> frames ${choiceStartFrame}..${totalFrames} (${choiceStartSec}s..${totalDurationSec}s)`);
  }
  console.log(`Publish metadata written -> ${publishMetaPath} ("${publishMeta.youtubeTitle}" | ${publishMeta.youtubeTitle.length} chars)`);
  for (const s of timelineScenes) {
    console.log(`  [${s.id}] ${s.startFrame}..${s.endFrame} (${s.durationSec}s) | ${s.camera} | ${s.env} | ${s.mood} | sfx:${s.sfx.join(',') || '-'}`);
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
