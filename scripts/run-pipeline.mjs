import { spawnSync } from 'node:child_process';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);

const isLive = args.includes('--live') || args.includes('--no-dry-run');
const isDryRun = !isLive;
const forcePublish = args.includes('--force');
const platformsArg = args.find((a) => a.startsWith('--platforms='));
const choiceArg = args.find((a) => a.startsWith('--choice='));
const onlyArg = args.find((a) => a.startsWith('--only='));
const onlyStep = onlyArg ? onlyArg.slice('--only='.length) : null;

function runStep(label, cmdArgs) {
  console.log(`\n============================================================`);
  console.log(`[PIPELINE] ${label}`);
  console.log(`============================================================`);
  const res = spawnSync(process.execPath, cmdArgs, {
    cwd: ROOT,
    stdio: 'inherit',
  });
  if (res.error) {
    console.error(`[PIPELINE ERROR] Falló "${label}": ${res.error.message}`);
    process.exit(1);
  }
  if (res.status !== 0) {
    console.error(`[PIPELINE ABORTADO] "${label}" terminó con código ${res.status}.`);
    process.exit(res.status || 1);
  }
}

const voiceArgs = ['scripts/generate-voiceover.mjs'];
if (choiceArg) voiceArgs.push(choiceArg);

const audioSteps = [
  ['1a/4 Validando guion (src/story/current-story.mjs)', ['scripts/validate-story.mjs']],
  ['1b/4 Generando voiceover, timeline y publish-meta.json', voiceArgs],
  ['1c/4 Generando SFX (public/sfx/) y música por actos (public/music/)', ['scripts/generate-sfx-music.mjs']],
  ['1d/4 Mezclando master-mix.wav', ['scripts/mix-master-audio.mjs']],
];

if (onlyStep === 'audio') {
  for (const [label, cmd] of audioSteps) runStep(label, cmd);
  process.exit(0);
}

const publishArgs = ['scripts/publish-social.mjs'];
if (isDryRun) publishArgs.push('--dry-run');
if (forcePublish) publishArgs.push('--force');
if (platformsArg) publishArgs.push(platformsArg);

const fullSteps = [
  ...audioSteps,
  ['2/4 Renderizando video 2.5D (1080x1920 @ 30fps)', ['--max-semi-space-size=4', 'scripts/render-video.mjs']],
  ['3/4 Ejecutando QA automático (FFmpeg + metadatos)', ['scripts/qa-check.mjs']],
  [`4/4 Publicando en redes (${isDryRun ? 'DRY-RUN' : 'LIVE'})`, publishArgs],
];

const startedAt = Date.now();
for (const [label, cmd] of fullSteps) {
  runStep(label, cmd);
}

const elapsedSec = ((Date.now() - startedAt) / 1000).toFixed(1);
console.log(`\n[PIPELINE COMPLETO] Finalizó sin errores en ${elapsedSec}s.`);
