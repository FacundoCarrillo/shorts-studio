import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const ROOT = path.resolve(import.meta.dirname, '..');
const WIN_EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browserExecutable =
  process.env.REMOTION_BROWSER_EXECUTABLE ||
  (process.platform === 'win32' && fs.existsSync(WIN_EDGE) ? WIN_EDGE : undefined);
const TIMELINE_PATH = path.join(ROOT, 'src', 'data', 'timeline.json');
const timeline = JSON.parse(fs.readFileSync(TIMELINE_PATH, 'utf8'));
const slug = timeline.storySlug || 'short';
const isSabiasQue = timeline.visualTheme === 'sabiasque-3d' || timeline.channel === 'sabiasque';
const isRoblox = timeline.visualTheme === 'roblox' || timeline.channel === 'qps';
const is3D = isRoblox || isSabiasQue;
const subdir = timeline.outputSubdir || (isSabiasQue ? 'sabiasque' : isRoblox ? 'qps' : '');
const OUT_DIR = subdir ? path.join(ROOT, 'out', subdir) : path.join(ROOT, 'out');
fs.mkdirSync(OUT_DIR, { recursive: true });

const glCliFlag = process.argv.find((a) => a.startsWith('--gl='));
const glCli = glCliFlag ? glCliFlag.slice('--gl='.length).trim() : '';
const glBackend =
  glCli ||
  process.env.REMOTION_GL ||
  (is3D ? (process.platform === 'linux' ? 'swangle' : 'angle') : undefined);
const chromiumOptions = glBackend
  ? {
      gl: glBackend,
      ...(process.platform === 'linux' && (glBackend === 'swangle' || glBackend === 'angle')
        ? { flags: { 'enable-unsafe-swiftshader': true } }
        : {}),
    }
  : undefined;

function midFrame(sceneId, ratio = 0.55, fallback = 30) {
  const s = (timeline.scenes || []).find((sc) => sc.id === sceneId);
  if (!s) return fallback;
  return Math.min(timeline.totalFrames - 1, Math.round(s.startFrame + (s.endFrame - s.startFrame) * ratio));
}

const PREVIEWS = isSabiasQue
  ? [
      { frame: midFrame('s01', 0.45, 30), file: `${slug}-preview-1-accion.png` },
      { frame: midFrame('s02', 0.65, 180), file: `${slug}-preview-2-badges.png` },
      { frame: midFrame('s03', 0.85, 360), file: `${slug}-preview-3-acercamiento.png` },
      { frame: midFrame('s04', 0.45, Math.max(40, timeline.totalFrames - 70)), file: `${slug}-preview-4-impacto.png` },
    ]
  : isRoblox
    ? [
        { frame: midFrame('s02', 0.5, 90), file: `${slug}-preview-1-roblox-house.png` },
        { frame: midFrame('s04', 0.5, 320), file: `${slug}-preview-2-roblox-school.png` },
        { frame: midFrame('s06', 0.5, 580), file: `${slug}-preview-3-roblox-city.png` },
        { frame: midFrame('s08', 0.5, 860), file: `${slug}-preview-4-roblox-lab.png` },
        { frame: midFrame('s10', 0.55, 1060), file: `${slug}-preview-5-roblox-zoom.png` },
      ]
    : [
        { frame: midFrame('s01', 0.5, 25), file: `${slug}-preview-1-auto.png` },
        { frame: midFrame('s02', 0.5, 90), file: `${slug}-preview-2-calle.png` },
        { frame: midFrame('s04', 0.5, 200), file: `${slug}-preview-3-pasillo.png` },
        { frame: midFrame('s15', 0.55, 850), file: `${slug}-preview-4-oficina-203.png` },
        { frame: Math.max(0, timeline.totalFrames - 45), file: `${slug}-preview-5-votacion-ab.png` },
      ];

async function main() {
  const modeLabel = isSabiasQue ? `Sabías Que 3D | gl=${glBackend}` : isRoblox ? `Roblox 3D | gl=${glBackend}` : 'Bruno 2.5D';
  console.log(`Bundling composition once (${modeLabel})...`);
  const bundleLocation = await bundle({
    entryPoint: path.join(ROOT, 'src', 'index.jsx'),
    publicDir: path.join(ROOT, 'public'),
    enableCaching: false,
  });

  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: 'ShortVideo',
    ...(browserExecutable ? { browserExecutable } : {}),
    ...(chromiumOptions ? { chromiumOptions } : {}),
  });

  for (const item of PREVIEWS) {
    const outPath = path.join(OUT_DIR, item.file);
    console.log(`Rendering frame ${item.frame} -> ${outPath}...`);
    await renderStill({
      composition,
      serveUrl: bundleLocation,
      output: outPath,
      frame: item.frame,
      imageFormat: 'png',
      ...(browserExecutable ? { browserExecutable } : {}),
      ...(chromiumOptions ? { chromiumOptions } : {}),
    });
  }
  console.log(`All ${PREVIEWS.length} preview PNGs rendered cleanly!`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
