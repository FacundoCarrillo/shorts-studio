import fs from 'node:fs';
import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';

const ROOT = path.resolve(import.meta.dirname, '..');
const WIN_EDGE = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const browserExecutable =
  process.env.REMOTION_BROWSER_EXECUTABLE ||
  (process.platform === 'win32' && fs.existsSync(WIN_EDGE) ? WIN_EDGE : undefined);
const TIMELINE_PATH = path.join(ROOT, 'src', 'data', 'timeline.json');
const timeline = JSON.parse(fs.readFileSync(TIMELINE_PATH, 'utf8'));
const slug = timeline.storySlug || 'short-video';
const subdir = timeline.outputSubdir || (timeline.channel === 'qps' ? 'qps' : '');
const OUT_DIR = subdir ? path.join(ROOT, 'out', subdir) : path.join(ROOT, 'out');
fs.mkdirSync(OUT_DIR, { recursive: true });
const OUT_MP4 = path.join(OUT_DIR, `${slug}.mp4`);

const isRoblox = timeline.visualTheme === 'roblox' || timeline.channel === 'qps';
const glBackend =
  process.env.REMOTION_GL ||
  (isRoblox ? (process.platform === 'linux' ? 'swangle' : 'angle') : undefined);
const chromiumOptions = glBackend
  ? {
      gl: glBackend,
      ...(process.platform === 'linux' && (glBackend === 'swangle' || glBackend === 'angle')
        ? { flags: { 'enable-unsafe-swiftshader': true } }
        : {}),
    }
  : undefined;
const concurrency = Number(process.env.REMOTION_CONCURRENCY || 2);

async function main() {
  console.log(
    `1/3 Empaquetando proyecto Remotion (${isRoblox ? 'Roblox 3D WebGL' : 'Bruno 2.5D'}${glBackend ? ` | gl=${glBackend}` : ''} | ${process.platform})...`
  );
  const bundleLocation = await bundle({
    entryPoint: path.join(ROOT, 'src', 'index.jsx'),
    publicDir: path.join(ROOT, 'public'),
    enableCaching: false,
  });

  console.log('2/3 Seleccionando composición ShortVideo...');
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: 'ShortVideo',
    ...(browserExecutable ? { browserExecutable } : {}),
    ...(chromiumOptions ? { chromiumOptions } : {}),
  });

  console.log(`3/3 Renderizando ${composition.durationInFrames} cuadros (${(composition.durationInFrames / composition.fps).toFixed(2)}s) -> ${OUT_MP4}`);
  let lastLoggedPct = -5;

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: 'h264',
    pixelFormat: 'yuv420p',
    outputLocation: OUT_MP4,
    ...(browserExecutable ? { browserExecutable } : {}),
    ...(chromiumOptions ? { chromiumOptions } : {}),
    concurrency,
    onProgress: ({ renderedFrames, encodedFrames, progress }) => {
      const pct = Math.floor(progress * 100);
      if (pct >= lastLoggedPct + 5 || renderedFrames === composition.durationInFrames) {
        lastLoggedPct = pct;
        console.log(`  Progreso: ${pct}% (renderizados: ${renderedFrames}/${composition.durationInFrames}, codificados: ${encodedFrames})`);
      }
    },
  });

  console.log(`Renderizado finalizado con éxito: ${OUT_MP4}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
