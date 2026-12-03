import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import 'dotenv/config';
import { google } from 'googleapis';

const ROOT = path.resolve(import.meta.dirname, '..');
const DATA_DIR = path.join(ROOT, 'data');
const LOGS_DIR = path.join(ROOT, 'logs');
const REPORT_PATH = path.join(DATA_DIR, 'analytics-report.json');

const DRY_RUN = process.argv.includes('--dry-run');

const CHANNELS = [
  {
    id: 'bruno',
    name: 'Bruno vs. Reglas de Supervivencia',
    historyPath: path.join(DATA_DIR, 'published-history.json'),
    statePath: path.join(DATA_DIR, 'campaign-state.json'),
    roadmapPath: path.join(DATA_DIR, 'season-roadmap.json'),
    tokenEnv: 'YOUTUBE_REFRESH_TOKEN',
  },
  {
    id: 'qps',
    name: '¿Qué Pasaría Si...? (Roblox 3D)',
    historyPath: path.join(DATA_DIR, 'published-history-qps.json'),
    statePath: path.join(DATA_DIR, 'qps-state.json'),
    roadmapPath: path.join(DATA_DIR, 'qps-roadmap.json'),
    tokenEnv: 'YOUTUBE_REFRESH_TOKEN_QPS',
  },
  {
    id: 'sabiasque',
    name: '¿Sabías Que...? (Humor Absurdo 3D)',
    historyPath: path.join(DATA_DIR, 'published-history-sabiasque.json'),
    statePath: path.join(DATA_DIR, 'sabiasque-state.json'),
    roadmapPath: path.join(DATA_DIR, 'sabiasque-roadmap.json'),
    tokenEnv: 'YOUTUBE_REFRESH_TOKEN_SABIASQUE',
  },
];

function readJsonSafe(filePath, fallback) {
  if (!fs.existsSync(filePath)) return fallback;
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return fallback;
  }
}

function countWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

function firstNWords(text, n = 12) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).slice(0, n).join(' ');
}

function extractHookTraits(title, storyText) {
  const sample = `${title || ''} ${firstNWords(storyText || '', 12)}`;
  return {
    wordCount: countWords(storyText || title),
    first12Words: firstNWords(storyText || title, 12),
    hasNumber: /\d/.test(sample),
    hasQuestion: /[¿?]/.test(sample),
    hasSecondPerson: /\b(vos|tu|tus|te|aguantar[ií]as|sobrevivir[ií]as|hac[eé]s|dorm[ií]s|pis[aá]s)\b/i.test(sample),
    hasUrgencyDanger: /\b(jam[aá]s|nunca|prohibido|alerta|peligro|mueras|cr[ií]tico|minutos|segundos|d[ií]as|AM|vot[aá]|A o B)\b/i.test(sample),
    hasChoiceHook: /\b(A o B|vot[aá]|qu[eé] hace)\b/i.test(title || ''),
  };
}

/**
 * Queries YouTube Data API v3 for up to the last 10 published videos of a channel.
 */
async function collectChannelMetrics(cfg) {
  const clientId = (process.env.YOUTUBE_CLIENT_ID || '').trim();
  const clientSecret = (process.env.YOUTUBE_CLIENT_SECRET || '').trim();
  const refreshToken = (process.env[cfg.tokenEnv] || '').trim();

  const history = readJsonSafe(cfg.historyPath, { version: 1, entries: [] });
  const ytEntries = (history.entries || [])
    .filter((e) => e?.platforms?.youtube?.videoId)
    .slice(-10);

  const result = {
    channel: cfg.id,
    channelName: cfg.name,
    tokenEnv: cfg.tokenEnv,
    apiStatus: 'ok',
    youtubeChannelTitle: null,
    youtubeChannelId: null,
    videosAnalyzed: 0,
    videos: [],
    top2Winners: [],
    bottom2Losers: [],
    winningPattern: null,
    note: null,
  };

  if (!clientId || !clientSecret || !refreshToken) {
    result.apiStatus = 'missing_credentials';
    result.note = `Falta ${cfg.tokenEnv} en .env / GitHub Secrets.`;
    return result;
  }

  const oauth2 = new google.auth.OAuth2(clientId, clientSecret);
  oauth2.setCredentials({ refresh_token: refreshToken });
  const youtube = google.youtube({ version: 'v3', auth: oauth2 });

  // Verify live OAuth connection to this channel
  try {
    const chRes = await youtube.channels.list({ part: ['snippet', 'statistics'], mine: true });
    const ch = (chRes.data.items || [])[0];
    if (ch) {
      result.youtubeChannelTitle = ch.snippet?.title || null;
      result.youtubeChannelId = ch.id || null;
    }
  } catch (err) {
    result.apiStatus = 'auth_error';
    result.note = `Error OAuth2 (${cfg.tokenEnv}): ${err.message}`;
    return result;
  }

  if (ytEntries.length === 0) {
    result.apiStatus = 'no_published_videos';
    result.note = 'Canal conectado OK, pero aún sin videos en su historial publicado.';
    return result;
  }

  const ids = [...new Set(ytEntries.map((e) => e.platforms.youtube.videoId))];
  let ytItems = [];
  try {
    const vRes = await youtube.videos.list({
      part: ['snippet', 'statistics', 'contentDetails'],
      id: ids,
    });
    ytItems = vRes.data.items || [];
  } catch (err) {
    result.apiStatus = 'api_error';
    result.note = `Error leyendo youtube.videos.list: ${err.message}`;
    return result;
  }

  const byId = new Map(ytItems.map((it) => [it.id, it]));
  const nowMs = Date.now();

  const metricsList = ytEntries.map((entry) => {
    const vid = entry.platforms.youtube.videoId;
    const yt = byId.get(vid);
    const stats = yt?.statistics || {};
    const views = Number(stats.viewCount || 0);
    const likes = Number(stats.likeCount || 0);
    const comments = Number(stats.commentCount || 0);
    const publishedAt = yt?.snippet?.publishedAt || entry.platforms.youtube.publishedAt || entry.firstPublishedAt;
    const pubMs = publishedAt ? new Date(publishedAt).getTime() : nowMs - 3600000;
    const hoursSincePublished = Number(Math.max(0.25, (nowMs - pubMs) / 3600000).toFixed(2));
    const viewsPerHour = Number((views / hoursSincePublished).toFixed(2));
    const engagementRatio = views > 0 ? Number(((likes + comments * 3) / views).toFixed(4)) : 0;
    const engagementPct = Number((engagementRatio * 100).toFixed(2));
    // Composite score blends velocity (views/h) and engagement quality
    const compositeScore = Number((viewsPerHour * (1 + engagementRatio * 20) + likes * 1.5 + comments * 5).toFixed(2));
    const liveTitle = yt?.snippet?.title || entry.youtubeTitle || entry.storyTitle;
    const liveDesc = yt?.snippet?.description || entry.storyTitle || '';

    return {
      videoId: vid,
      url: `https://youtube.com/shorts/${vid}`,
      storySlug: entry.storySlug,
      storyTitle: entry.storyTitle,
      youtubeTitle: liveTitle,
      publishedAt,
      hoursSincePublished,
      views,
      likes,
      comments,
      viewsPerHour,
      engagementRatio,
      engagementPct,
      compositeScore,
      traits: extractHookTraits(liveTitle, liveDesc),
    };
  });

  metricsList.sort((a, b) => b.compositeScore - a.compositeScore);
  result.videosAnalyzed = metricsList.length;
  result.videos = metricsList;
  result.top2Winners = metricsList.slice(0, Math.min(2, metricsList.length));
  result.bottom2Losers =
    metricsList.length >= 4
      ? metricsList.slice(-2).reverse()
      : metricsList.length >= 2
        ? metricsList.slice(Math.min(2, metricsList.length - 1)).reverse()
        : [];

  // Diagnose winning pattern from Top 2 vs Bottom 2
  const winners = result.top2Winners;
  const losers = result.bottom2Losers;
  const pct = (arr, fn) => (arr.length ? arr.filter(fn).length / arr.length : 0);

  const preferNumberHook = pct(winners, (v) => v.traits.hasNumber) >= pct(losers, (v) => v.traits.hasNumber);
  const preferQuestionHook = pct(winners, (v) => v.traits.hasQuestion) >= pct(losers, (v) => v.traits.hasQuestion);
  const preferSecondPerson = pct(winners, (v) => v.traits.hasSecondPerson) >= pct(losers, (v) => v.traits.hasSecondPerson);
  const preferUrgency = pct(winners, (v) => v.traits.hasUrgencyDanger) >= pct(losers, (v) => v.traits.hasUrgencyDanger);
  const avgWinnerEng = winners.length
    ? Number((winners.reduce((a, v) => a + v.engagementPct, 0) / winners.length).toFixed(2))
    : 0;
  const avgWinnerVelocity = winners.length
    ? Number((winners.reduce((a, v) => a + v.viewsPerHour, 0) / winners.length).toFixed(2))
    : 0;

  const takeaways = [];
  if (preferNumberHook) takeaways.push('Incluir número/hora/dato concreto en las primeras 12 palabras del gancho 0:00');
  if (preferQuestionHook) takeaways.push('Abrir o titular con pregunta directa que dispare curiosidad inmediata');
  if (preferSecondPerson) takeaways.push('Hablar en segunda persona ("vos / tu / te") para elevar comentarios');
  if (preferUrgency) takeaways.push('Mantener prohibición o peligro inmediato en el segundo 0:00 sin intro lenta');

  result.winningPattern = {
    avgWinnerEngagementPct: avgWinnerEng,
    avgWinnerViewsPerHour: avgWinnerVelocity,
    preferNumberHook,
    preferQuestionHook,
    preferSecondPerson,
    preferUrgency,
    takeaways,
  };

  return result;
}

/**
 * Ensures a Shorts title stays <= 60 chars and always ends with "#Shorts".
 */
function formatShortsTitle(rawTitle) {
  const clean = String(rawTitle || '').replace(/\s*#Shorts\b/gi, '').trim();
  const suffix = ' #Shorts';
  const maxBase = 60 - suffix.length;
  const base = clean.length <= maxBase ? clean : `${clean.slice(0, maxBase - 1).trim()}…`;
  return `${base}${suffix}`;
}

/**
 * Optimizes the next 5 unpublished episodes of Bruno (season-roadmap.json)
 * while strictly keeping story coherence, season structure, and 0:00 hook rules intact.
 */
function optimizeBrunoUpcoming(cfg, channelReport) {
  const roadmap = readJsonSafe(cfg.roadmapPath, null);
  const state = readJsonSafe(cfg.statePath, { seasonId: 'S01', episodeNumber: 1 });
  if (!roadmap || !Array.isArray(roadmap.seasons)) return { changes: [], roadmap: null };

  const pattern = channelReport.winningPattern || {
    preferNumberHook: true,
    preferQuestionHook: true,
    preferUrgency: true,
  };

  // Flatten all upcoming episodes after current episodeNumber
  const upcoming = [];
  let passedCurrent = false;
  for (const season of roadmap.seasons) {
    for (const ep of season.episodes || []) {
      const isCurrent = season.seasonId === state.seasonId && ep.ep === state.episodeNumber;
      if (isCurrent) {
        passedCurrent = true;
        continue; // Current already published or active; optimize the NEXT 5 upcoming
      }
      if (passedCurrent && upcoming.length < 5) {
        upcoming.push({ season, ep });
      }
    }
  }

  const changes = [];
  for (const { season, ep } of upcoming) {
    const beforeHook = ep.hookRule || '';
    const beforeTitle = (ep.isSeasonFinale ? ep.titleHook : ep.choice?.titleHook) || '';

    let newHook = beforeHook.trim();
    // Apply winning 0:00 pattern: inject clock/urgency anchor if missing and keep <= 11 words
    if (pattern.preferNumberHook && ep.clockPeak && !/\d/.test(newHook) && countWords(newHook) <= 8) {
      const lowered = newHook.charAt(0).toLowerCase() + newHook.slice(1);
      newHook = `A las ${ep.clockPeak}, ${lowered}`;
    }
    if (pattern.preferUrgency && !/[!¡]$/.test(newHook) && !/\b(jam[aá]s|nunca|no )\b/i.test(newHook) && countWords(newHook) <= 9) {
      newHook = `Jamás rompas esto: ${newHook.charAt(0).toLowerCase()}${newHook.slice(1)}`;
    }

    let newTitle = beforeTitle;
    if (!ep.isSeasonFinale && ep.choice) {
      const stripped = beforeTitle.replace(/\s*#Shorts\b/gi, '').trim();
      const hasVote = /A o B|vot[aá]/i.test(stripped);
      const hasQuestion = /[¿?]/.test(stripped);
      if (stripped) {
        let base = stripped;
        if (!hasVote) base = `${base} · A o B`;
        if (pattern.preferQuestionHook && !hasQuestion && base.length <= 48) {
          const splitVote = base.match(/^(.*?)\s*(·\s*A o B|Vot[aá]\s+A o B.*)$/i);
          if (splitVote) {
            const lead = splitVote[1].replace(/^[¡!]+/, '').replace(/[.!]+$/, '').trim();
            base = `¿${lead}? ${splitVote[2].replace(/^·\s*/, '')}`;
          } else {
            base = `¿${base.replace(/^[¡!]+/, '').replace(/[.!]+$/, '').replace(/!/g, '')}?`;
          }
        }
        newTitle = formatShortsTitle(base);
      } else {
        const clockTag = ep.clockPeak ? ` a las ${ep.clockPeak}` : '';
        newTitle = formatShortsTitle(`¿Qué hace Bruno${clockTag}? Votá A o B`);
      }
      ep.choice.titleHook = newTitle;
    } else if (ep.isSeasonFinale) {
      newTitle = formatShortsTitle(beforeTitle || `FINAL ${season.title}: ¿Sobrevive Bruno?`);
      ep.titleHook = newTitle;
    }

    ep.hookRule = newHook;
    ep.lastOptimizedAt = new Date().toISOString();

    if (beforeHook !== newHook || beforeTitle !== newTitle) {
      changes.push({
        id: `${season.seasonId} Ep.${ep.ep}`,
        beforeHook,
        afterHook: newHook,
        beforeTitle,
        afterTitle: newTitle,
      });
    }
  }

  return { changes, roadmap };
}

/**
 * Optimizes the next 5 unpublished episodes of QPS Roblox 3D (qps-roadmap.json).
 */
function optimizeQpsUpcoming(cfg, channelReport) {
  const roadmap = readJsonSafe(cfg.roadmapPath, null);
  const state = readJsonSafe(cfg.statePath, { currentEpisodeIndex: 0 });
  if (!roadmap || !Array.isArray(roadmap.episodes)) return { changes: [], roadmap: null };

  const pattern = channelReport.winningPattern || {
    preferNumberHook: true,
    preferQuestionHook: true,
    preferSecondPerson: true,
  };

  const startIdx = Math.max(0, Number(state.currentEpisodeIndex || 0));
  const slice = roadmap.episodes.slice(startIdx, startIdx + 5);
  const changes = [];

  for (const ep of slice) {
    const beforeTitle = ep.youtubeTitle || '';
    const beforeCta = ep.ctaQuestion || '';

    let newTitle = beforeTitle;
    if (pattern.preferQuestionHook && !/[¿?]/.test(newTitle)) {
      const stripped = newTitle.replace(/\s*#Shorts\b/gi, '').trim();
      newTitle = formatShortsTitle(`¿${stripped}?`);
    } else {
      newTitle = formatShortsTitle(newTitle);
    }

    let newCta = beforeCta.trim();
    if (pattern.preferSecondPerson && !/\b(vos|tu|te|aguantar[ií]as|sobrevivir[ií]as)\b/i.test(newCta)) {
      newCta = newCta.replace(/\?$/, '') + ' vos?';
    }

    ep.youtubeTitle = newTitle;
    ep.ctaQuestion = newCta;
    ep.lastOptimizedAt = new Date().toISOString();

    if (beforeTitle !== newTitle || beforeCta !== newCta) {
      changes.push({
        id: `Ep.${ep.id} (${ep.slug})`,
        beforeHook: beforeCta,
        afterHook: newCta,
        beforeTitle,
        afterTitle: newTitle,
      });
    }
  }

  return { changes, roadmap };
}

/**
 * Optimizes the next 5 unpublished episodes of SabiasQue 3D (sabiasque-roadmap.json).
 */
function optimizeSabiasQueUpcoming(cfg, channelReport) {
  const roadmap = readJsonSafe(cfg.roadmapPath, null);
  const state = readJsonSafe(cfg.statePath, { currentEpisodeIndex: 0 });
  if (!roadmap || !Array.isArray(roadmap.episodes)) return { changes: [], roadmap: null };

  const pattern = channelReport.winningPattern || {
    preferQuestionHook: true,
    preferSecondPerson: true,
  };

  const startIdx = Math.max(0, Number(state.currentEpisodeIndex || 0));
  const slice = roadmap.episodes.slice(startIdx, startIdx + 5);
  const changes = [];

  for (const ep of slice) {
    const beforeTitle = ep.youtubeTitle || '';
    const beforeAction = ep.everydayAction || '';

    let newTitle = beforeTitle;
    if (pattern.preferQuestionHook && !/[¿?]/.test(newTitle)) {
      const stripped = newTitle.replace(/\s*#Shorts\b/gi, '').trim();
      newTitle = formatShortsTitle(`¿${stripped}?`);
    } else {
      newTitle = formatShortsTitle(newTitle);
    }

    let newAction = beforeAction.trim();
    if (!/^¿Sab[ií]as que\b/i.test(newAction)) {
      newAction = `¿Sabías que ${newAction.charAt(0).toLowerCase()}${newAction.slice(1)}`;
    }

    ep.youtubeTitle = newTitle;
    ep.everydayAction = newAction;
    ep.lastOptimizedAt = new Date().toISOString();

    if (beforeTitle !== newTitle || beforeAction !== newAction) {
      changes.push({
        id: `Ep.${ep.id} (${ep.slug})`,
        beforeHook: beforeAction,
        afterHook: newAction,
        beforeTitle,
        afterTitle: newTitle,
      });
    }
  }

  return { changes, roadmap };
}

function buildMarkdownReport(report, allChanges) {
  const dateStr = new Date().toISOString().slice(0, 10);
  const lines = [
    `# Reporte Semanal de Optimización Continua (${dateStr})`,
    '',
    `> Generado por \`scripts/optimize-from-metrics.mjs\` (${DRY_RUN ? 'DRY-RUN' : 'LIVE'})`,
    '',
  ];

  for (const ch of report.channels) {
    lines.push(`## ${ch.channel.toUpperCase()} — ${ch.channelName}`);
    lines.push(`- **Estado API:** \`${ch.apiStatus}\`${ch.youtubeChannelTitle ? ` · Canal: **${ch.youtubeChannelTitle}** (\`${ch.youtubeChannelId}\`)` : ''}`);
    if (ch.note) lines.push(`- **Nota:** ${ch.note}`);
    lines.push(`- **Videos analizados:** ${ch.videosAnalyzed}`);
    lines.push('');

    if (ch.videos.length > 0) {
      lines.push('| Ranking | Video | Vistas | Likes | Comentarios | Engagement | Vistas/h |');
      lines.push('| :--- | :--- | ---: | ---: | ---: | ---: | ---: |');
      ch.videos.forEach((v, i) => {
        const badge = i < 2 ? '🏆 TOP' : i >= ch.videos.length - 2 && ch.videos.length >= 4 ? '⚠️ LOW' : `#${i + 1}`;
        lines.push(`| ${badge} | [${v.youtubeTitle}](${v.url}) | ${v.views} | ${v.likes} | ${v.comments} | ${v.engagementPct}% | ${v.viewsPerHour} |`);
      });
      lines.push('');
    }

    if (ch.winningPattern && ch.winningPattern.takeaways.length > 0) {
      lines.push('**Patrones ganadores detectados:**');
      for (const t of ch.winningPattern.takeaways) lines.push(`- ${t}`);
      lines.push('');
    }

    const chChanges = allChanges[ch.channel] || [];
    if (chChanges.length > 0) {
      lines.push(`**Ajustes aplicados a próximos episodios (${chChanges.length}):**`);
      lines.push('| Episodio | Campo | Antes | Después |');
      lines.push('| :--- | :--- | :--- | :--- |');
      for (const c of chChanges) {
        if (c.beforeHook !== c.afterHook) {
          lines.push(`| ${c.id} | Gancho/CTA | ${c.beforeHook} | ${c.afterHook} |`);
        }
        if (c.beforeTitle !== c.afterTitle) {
          lines.push(`| ${c.id} | Título YT | ${c.beforeTitle} | ${c.afterTitle} |`);
        }
      }
      lines.push('');
    } else {
      lines.push('_Próximos 5 episodios ya cumplían las reglas de los ganadores (sin reescrituras necesarias)._');
      lines.push('');
    }
  }

  return lines.join('\n');
}

export async function runOptimizer() {
  console.log(`=== AUTO-OPTIMIZADOR MULTI-CANAL (${DRY_RUN ? 'DRY-RUN' : 'LIVE'}) ===\n`);

  const channelReports = [];
  const allChanges = {};

  for (const cfg of CHANNELS) {
    console.log(`--- Analizando canal: ${cfg.id.toUpperCase()} (${cfg.name}) ---`);
    const chReport = await collectChannelMetrics(cfg);
    channelReports.push(chReport);

    console.log(
      `  API: ${chReport.apiStatus}${chReport.youtubeChannelTitle ? ` -> ${chReport.youtubeChannelTitle} (${chReport.youtubeChannelId})` : ''}${chReport.note ? ` | ${chReport.note}` : ''}`
    );

    if (chReport.videos.length > 0) {
      for (const v of chReport.videos) {
        console.log(
          `    [${v.videoId}] "${v.youtubeTitle}" | ${v.views} vistas (${v.viewsPerHour}/h) | ${v.likes} likes | ${v.comments} com. | eng: ${v.engagementPct}% | score: ${v.compositeScore}`
        );
      }
      console.log(`  Top Ganadores: ${chReport.top2Winners.map((v) => `${v.storySlug} (${v.views}v, ${v.engagementPct}%)`).join(' | ')}`);
      if (chReport.bottom2Losers.length > 0) {
        console.log(`  Peor rendimiento: ${chReport.bottom2Losers.map((v) => `${v.storySlug} (${v.views}v, ${v.engagementPct}%)`).join(' | ')}`);
      }
    }

    // Diagnose & prepare rewrites for next 5 unpublished episodes
    const optRes =
      cfg.id === 'bruno'
        ? optimizeBrunoUpcoming(cfg, chReport)
        : cfg.id === 'qps'
          ? optimizeQpsUpcoming(cfg, chReport)
          : optimizeSabiasQueUpcoming(cfg, chReport);

    allChanges[cfg.id] = optRes.changes;
    console.log(`  Optimizaciones detectadas (próximos 5 episodios): ${optRes.changes.length}`);
    for (const c of optRes.changes) {
      if (c.beforeHook !== c.afterHook) console.log(`    [${c.id}] Gancho: "${c.beforeHook}" -> "${c.afterHook}"`);
      if (c.beforeTitle !== c.afterTitle) console.log(`    [${c.id}] Título: "${c.beforeTitle}" -> "${c.afterTitle}"`);
    }

    if (!DRY_RUN && optRes.roadmap && optRes.changes.length > 0) {
      fs.writeFileSync(cfg.roadmapPath, JSON.stringify(optRes.roadmap, null, 2) + '\n', 'utf8');
      console.log(`  [SAVED] Roadmap actualizado -> ${path.relative(ROOT, cfg.roadmapPath)}`);
    }
    console.log('');
  }

  const report = {
    generatedAt: new Date().toISOString(),
    dryRun: DRY_RUN,
    channels: channelReports,
  };

  const today = new Date().toISOString().slice(0, 10);
  const mdPath = path.join(LOGS_DIR, `optimization-${today}.md`);
  const mdContent = buildMarkdownReport(report, allChanges);

  fs.mkdirSync(LOGS_DIR, { recursive: true });
  fs.writeFileSync(mdPath, mdContent, 'utf8');
  console.log(`Resumen Markdown escrito -> ${mdPath}`);

  if (!DRY_RUN) {
    fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');
    console.log(`Reporte JSON guardado -> ${REPORT_PATH}`);
  } else {
    fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2) + '\n', 'utf8');
    console.log(`[DRY-RUN] Reporte analítico guardado en ${REPORT_PATH} (roadmaps NO modificados).`);
  }

  return report;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  runOptimizer().catch((err) => {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  });
}
