import path from 'node:path';
import { bundle } from '@remotion/bundler';
import { renderStill, selectComposition } from '@remotion/renderer';

const ROOT = path.resolve(import.meta.dirname, '..');
const BROWSER = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';

const PREVIEWS = [
  { frame: 956, file: 'v2-preview-1-cocina.png' },
  { frame: 1378, file: 'v2-preview-2-living-zoom.png' },
  { frame: 1528, file: 'v2-preview-3-policia-ladron.png' },
];

async function main() {
  console.log('Bundling composition once...');
  const bundleLocation = await bundle({
    entryPoint: path.join(ROOT, 'src', 'index.jsx'),
    publicDir: path.join(ROOT, 'public'),
    enableCaching: false,
  });

  const composition = await selectComposition({
    serveUrl: bundleLocation,
    id: 'ShortVideo',
    browserExecutable: BROWSER,
  });

  for (const item of PREVIEWS) {
    const outPath = path.join(ROOT, 'out', item.file);
    console.log(`Rendering frame ${item.frame} -> ${item.file}...`);
    await renderStill({
      composition,
      serveUrl: bundleLocation,
      output: outPath,
      frame: item.frame,
      imageFormat: 'png',
      browserExecutable: BROWSER,
    });
  }
  console.log('All 3 preview PNGs rendered cleanly!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
