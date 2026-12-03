import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import ffmpegStatic from 'ffmpeg-static';

const ROOT = path.resolve(import.meta.dirname, '..');
const REMOTION_FFMPEG = path.join(ROOT, 'node_modules', '@remotion', 'compositor-win32-x64-msvc', 'ffmpeg.exe');
const FFMPEG = ffmpegStatic && fs.existsSync(ffmpegStatic) ? ffmpegStatic : (fs.existsSync(REMOTION_FFMPEG) ? REMOTION_FFMPEG : 'ffmpeg');
const OUT_COMPILADOS_DIR = path.join(ROOT, 'out', 'compilados');
const ROADMAP_PATH = path.join(ROOT, 'data', 'season-roadmap.json');

/**
 * Compiles all 6 vertical Shorts of a completed season into a single
 * 1920x1080 horizontal (16:9) full-season compilation with blurred ambient backdrop.
 */
export function compileSeason(seasonId) {
  const roadmap = JSON.parse(fs.readFileSync(ROADMAP_PATH, 'utf8'));
  const season = roadmap.seasons.find((s) => s.seasonId === seasonId);
  if (!season) {
    throw new Error(`Temporada no encontrada en roadmap: ${seasonId}`);
  }

  fs.mkdirSync(OUT_COMPILADOS_DIR, { recursive: true });

  const episodeFiles = [];
  for (const ep of season.episodes) {
    const slug = `${season.seasonId.toLowerCase()}-ep${String(ep.ep).padStart(2, '0')}-${season.slug}`;
    const candidate = path.join(ROOT, 'out', `${slug}.mp4`);
    if (fs.existsSync(candidate)) {
      episodeFiles.push(candidate);
    }
  }

  if (episodeFiles.length === 0) {
    throw new Error(`No hay capítulos renderizados en out/ para compilar la temporada ${seasonId}.`);
  }

  const outMp4 = path.join(OUT_COMPILADOS_DIR, `${season.seasonId}-${season.slug}-completo-1080p.mp4`);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), `shorts-compile-${seasonId}-`));

  console.log(`=== COMPILADO DE TEMPORADA (${season.seasonId}: ${season.title}) ===`);
  console.log(`Uniendo ${episodeFiles.length}/${season.episodes.length} episodios en 1920x1080 -> ${outMp4}`);

  try {
    const horizontalParts = [];
    for (let i = 0; i < episodeFiles.length; i++) {
      const src = episodeFiles[i];
      const partOut = path.join(tmpDir, `part_${i}.mp4`);
      // Convert 9:16 vertical Short to 1920x1080 horizontal with darkened blurred ambient background
      const vf =
        'split[bg][fg];' +
        '[bg]scale=1920:1080:force_original_aspect_ratio=increase,crop=1920:1080,boxblur=24:6,eq=brightness=-0.18[bg2];' +
        '[fg]scale=-2:1080[fg2];' +
        '[bg2][fg2]overlay=(W-w)/2:(H-h)/2,fps=30,format=yuv420p';

      console.log(`  [${i + 1}/${episodeFiles.length}] Adaptando a 1920x1080: ${path.basename(src)}`);
      const res = spawnSync(
        FFMPEG,
        [
          '-y', '-i', src,
          '-filter_complex', vf,
          '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20',
          '-c:a', 'aac', '-b:a', '192k', '-ar', '48000', '-ac', '2',
          partOut,
        ],
        { stdio: 'pipe', encoding: 'utf8' }
      );
      if (res.status !== 0) {
        throw new Error(`FFmpeg falló al adaptar ${path.basename(src)}: ${(res.stderr || '').slice(-400)}`);
      }
      horizontalParts.push(partOut);
    }

    const concatListPath = path.join(tmpDir, 'concat.txt');
    const listContent = horizontalParts.map((p) => `file '${p.replace(/\\/g, '/').replace(/'/g, "'\\''")}'`).join('\n');
    fs.writeFileSync(concatListPath, listContent, 'utf8');

    const mergeRes = spawnSync(
      FFMPEG,
      ['-y', '-f', 'concat', '-safe', '0', '-i', concatListPath, '-c', 'copy', '-movflags', '+faststart', outMp4],
      { stdio: 'pipe', encoding: 'utf8' }
    );
    if (mergeRes.status !== 0) {
      throw new Error(`FFmpeg falló al concatenar temporada: ${(mergeRes.stderr || '').slice(-400)}`);
    }

    const sizeMb = (fs.statSync(outMp4).size / (1024 * 1024)).toFixed(2);
    console.log(`[COMPILADO LISTO] ${outMp4} (${sizeMb} MB, 1920x1080, ${episodeFiles.length} capítulos)`);
    return outMp4;
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const flag = process.argv.find((a) => a.startsWith('--season='));
  const seasonId = flag ? flag.slice('--season='.length).trim().toUpperCase() : 'S01';
  compileSeason(seasonId);
}
