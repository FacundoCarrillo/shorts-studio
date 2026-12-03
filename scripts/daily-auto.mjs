import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const ROOT = path.resolve(import.meta.dirname, '..');
const LOGS_DIR = path.join(ROOT, 'logs');
fs.mkdirSync(LOGS_DIR, { recursive: true });

const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run');
const choiceArg = args.find((a) => a.startsWith('--choice='));
const epArg = args.find((a) => a.startsWith('--ep='));
const glArg = args.find((a) => a.startsWith('--gl='));
const channelFlag = args.find((a) => a.startsWith('--channel='));
const rawCh = channelFlag ? channelFlag.slice('--channel='.length).trim().toLowerCase() : 'bruno';
const channel = rawCh === 'qps' ? 'qps' : rawCh === 'sabiasque' ? 'sabiasque' : 'bruno';

const today = new Date().toISOString().slice(0, 10);
const logFile = path.join(
  LOGS_DIR,
  channel === 'sabiasque'
    ? `daily-sabiasque-${today}.log`
    : channel === 'qps'
      ? `daily-qps-${today}.log`
      : `daily-${today}.log`
);
const logStream = fs.createWriteStream(logFile, { flags: 'a' });

function writeLog(msg) {
  const line = `[${new Date().toISOString()}] ${msg}\n`;
  process.stdout.write(line);
  logStream.write(line);
}

function runNodeStep(label, scriptArgs) {
  return new Promise((resolve, reject) => {
    writeLog(`=== STEP: ${label} ===`);
    const child = spawn(process.execPath, scriptArgs, {
      cwd: ROOT,
      env: process.env,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    child.stdout.on('data', (chunk) => {
      process.stdout.write(chunk);
      logStream.write(chunk);
    });
    child.stderr.on('data', (chunk) => {
      process.stderr.write(chunk);
      logStream.write(chunk);
    });
    child.on('error', reject);
    child.on('close', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`Step "${label}" exited with code ${code}`));
    });
  });
}

async function main() {
  const startedAt = Date.now();
  writeLog(`INICIO DAILY-AUTO [${channel.toUpperCase()}] (${isDryRun ? 'DRY-RUN' : 'LIVE'}) -> ${logFile}`);

  const writeArgs = ['scripts/write-episode.mjs', `--channel=${channel}`];
  if (choiceArg) writeArgs.push(choiceArg);
  if (epArg) writeArgs.push(epArg);

  const voiceArgs = ['scripts/generate-voiceover.mjs', `--channel=${channel}`];

  const publishArgs = ['scripts/publish-social.mjs', `--channel=${channel}`];
  if (isDryRun) publishArgs.push('--dry-run');

  const steps = [];
  if (channel === 'bruno') {
    steps.push(['1/8 Leer votos y métricas del episodio anterior', ['scripts/fetch-winning-choice.mjs', ...(isDryRun ? ['--check-only'] : [])]]);
  }
  const renderArgs = ['--max-semi-space-size=4', 'scripts/render-video.mjs'];
  if (glArg) renderArgs.push(glArg);

  steps.push(
    [`Escribir guion del episodio (${channel})`, writeArgs],
    ['Validar reglas de retención', ['scripts/validate-story.mjs']],
    [`Generar voiceover (ElevenLabs) + timeline + publish-meta (${channel})`, voiceArgs],
    ['Verificar/generar SFX diegéticos y música 3 actos', ['scripts/generate-sfx-music.mjs']],
    ['Mezclar master-mix.wav', ['scripts/mix-master-audio.mjs']],
    ['Renderizar video (1080x1920 @ 30fps)', renderArgs],
    ['Ejecutar QA automático (FFmpeg + metadatos)', ['scripts/qa-check.mjs']],
    [`Publicar en redes [${channel.toUpperCase()}] (${isDryRun ? 'DRY-RUN' : 'LIVE'})`, publishArgs]
  );

  for (const [label, cmd] of steps) {
    await runNodeStep(label, cmd);
  }

  const elapsed = ((Date.now() - startedAt) / 1000).toFixed(1);
  writeLog(`DAILY-AUTO [${channel.toUpperCase()}] FINALIZADO CON ÉXITO en ${elapsed}s.`);
  logStream.end();
}

main().catch((err) => {
  writeLog(`DAILY-AUTO [${channel.toUpperCase()}] ABORTADO: ${err.message}`);
  logStream.end(() => process.exit(1));
});
