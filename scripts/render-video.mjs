import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderMedia, selectComposition } from '@remotion/renderer';

const ROOT = path.resolve(import.meta.dirname, '..');
const BROWSER = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
const OUT_MP4 = path.join(ROOT, 'out', 'estacionamiento-diplomatico-25d.mp4');

async function main() {
  console.log('1/3 Empaquetando proyecto Remotion v2 (sin caché pesada)...');
  const bundleLocation = await bundle({
    entryPoint: path.join(ROOT, 'src', 'index.jsx'),
    publicDir: path.join(ROOT, 'public'),
    enableCaching: false,
  });

  console.log('2/3 Seleccionando composición ShortVideo...');
  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: 'ShortVideo',
    browserExecutable: BROWSER,
  });

  console.log(`3/3 Renderizando ${composition.durationInFrames} cuadros (${(composition.durationInFrames / composition.fps).toFixed(2)}s) -> ${OUT_MP4}`);
  let lastLoggedPct = -5;

  await renderMedia({
    composition,
    serveUrl: bundleLocation,
    codec: 'h264',
    pixelFormat: 'yuv420p',
    outputLocation: OUT_MP4,
    browserExecutable: BROWSER,
    concurrency: 2,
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
