import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import 'dotenv/config';
import { google } from 'googleapis';
import { loadCampaignState, saveCampaignState } from './campaign-manager.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const HISTORY_PATH = path.join(ROOT, 'data', 'published-history.json');
const ROADMAP_PATH = path.join(ROOT, 'data', 'season-roadmap.json');

const CHECK_ONLY = process.argv.includes('--check-only');

function loadPublishedHistory() {
  if (!fs.existsSync(HISTORY_PATH)) return { version: 1, entries: [] };
  const data = JSON.parse(fs.readFileSync(HISTORY_PATH, 'utf8'));
  return { version: 1, entries: Array.isArray(data.entries) ? data.entries : [] };
}

function getLatestYoutubeEntry(history) {
  const ytEntries = history.entries.filter(
    (e) => e.platforms && e.platforms.youtube && e.platforms.youtube.status === 'published' && e.platforms.youtube.videoId
  );
  if (ytEntries.length === 0) return null;
  return ytEntries[ytEntries.length - 1];
}

function getRiskyOption(roadmap, seasonId, epNum) {
  const season = roadmap.seasons.find((s) => s.seasonId === seasonId) || roadmap.seasons[0];
  const ep = season.episodes.find((e) => e.ep === epNum);
  return (ep && ep.choice && ep.choice.riskyOption) || 'A';
}

/**
 * Classifies a viewer comment as voting for 'A', 'B', or null.
 * Ignores our own bot prompt comment ("Comentá A o B...").
 */
export function parseCommentVote(rawText) {
  const text = String(rawText || '').trim();
  if (!text) return null;
  // Ignore our own pinned CTA comment or comments mentioning both options symmetrically
  if (/coment[aá]\s+a\s+o\s+b|animo\s+la\s+opci[oó]n\s+m[aá]s\s+votada/i.test(text)) return null;

  const hasA = /(?:^|[\s.,!?¡¿(\-])(?:opci[oó]n\s*a|voto\s*(?:por\s*)?(?:la\s*)?a|la\s+a|elijo\s*(?:la\s*)?a|a)(?:$|[\s.,!?)\-:]|!)/i.test(text) || text.includes('🅰');
  const hasB = /(?:^|[\s.,!?¡¿(\-])(?:opci[oó]n\s*b|voto\s*(?:por\s*)?(?:la\s*)?b|la\s+b|elijo\s*(?:la\s*)?b|b)(?:$|[\s.,!?)\-:]|!)/i.test(text) || text.includes('🅱');

  if (hasA && !hasB) return 'A';
  if (hasB && !hasA) return 'B';
  return null;
}

function advanceCampaignCursor(state, roadmap, winningChoice, wasSeasonFinale) {
  const seasons = roadmap.seasons;
  let seasonIndex = Math.max(0, seasons.findIndex((s) => s.seasonId === state.seasonId));
  let epNum = state.episodeNumber || 1;
  let seasonEpisodeVideos = Array.isArray(state.seasonEpisodeVideos) ? [...state.seasonEpisodeVideos] : [];

  if (wasSeasonFinale || epNum >= roadmap.episodesPerSeason) {
    // Jump automatically to Season N+1, Episode 1 (wraps cleanly after S05)
    seasonIndex = (seasonIndex + 1) % seasons.length;
    epNum = 1;
    seasonEpisodeVideos = [];
    winningChoice = null;
  } else {
    epNum += 1;
  }

  const nextSeason = seasons[seasonIndex];
  return {
    ...state,
    currentDay: (state.currentDay || 1) + 1,
    seasonId: nextSeason.seasonId,
    seasonIndex,
    seasonTitle: nextSeason.title,
    episodeNumber: epNum,
    previousChoice: winningChoice,
    winningChoice,
    seasonEpisodeVideos,
  };
}

export async function fetchWinningChoice({ checkOnly = CHECK_ONLY } = {}) {
  const roadmap = JSON.parse(fs.readFileSync(ROADMAP_PATH, 'utf8'));
  const state = loadCampaignState();
  const history = loadPublishedHistory();
  const latest = getLatestYoutubeEntry(history);

  const clientId = (process.env.YOUTUBE_CLIENT_ID || '').trim();
  const clientSecret = (process.env.YOUTUBE_CLIENT_SECRET || '').trim();
  const refreshToken = (process.env.YOUTUBE_REFRESH_TOKEN || '').trim();

  const riskyFallback = getRiskyOption(roadmap, state.seasonId, state.episodeNumber);
  const currentSeason = roadmap.seasons.find((s) => s.seasonId === state.seasonId) || roadmap.seasons[0];
  const currentSlug = `${state.seasonId.toLowerCase()}-ep${String(state.episodeNumber).padStart(2, '0')}-${currentSeason.slug}`;

  console.log('=== LECTURA AUTOMÁTICA DE VOTOS Y MÉTRICAS ===');
  console.log(`Campaña actual: ${state.seasonId} "${state.seasonTitle}" · Ep.${state.episodeNumber} (Día ${state.currentDay || 1}/30)`);

  if (!latest) {
    console.log('No hay videos publicados aún en data/published-history.json. Manteniendo episodio actual.');
    return { state, winningChoice: state.winningChoice || null, metrics: null };
  }

  const videoId = latest.platforms.youtube.videoId;
  const isCurrentEpisodePublished = latest.storySlug === currentSlug;
  console.log(`Último video publicado en YouTube: ${latest.storySlug} (ID: ${videoId}) | coincide con episodio actual: ${isCurrentEpisodePublished}`);

  let metrics = { videoId, views: 0, likes: 0, comments: 0, fetchedAt: new Date().toISOString() };
  let votesA = 0;
  let votesB = 0;
  let weightedA = 0;
  let weightedB = 0;
  let reason = 'fallback_no_credentials';

  if (clientId && clientSecret && refreshToken) {
    const auth = new google.auth.OAuth2(clientId, clientSecret);
    auth.setCredentials({ refresh_token: refreshToken });
    const youtube = google.youtube({ version: 'v3', auth });

    // 1. Video metrics (views, likes, comments)
    try {
      const statsRes = await youtube.videos.list({ part: ['statistics'], id: [videoId] });
      const st = statsRes.data.items && statsRes.data.items[0] && statsRes.data.items[0].statistics;
      if (st) {
        metrics = {
          videoId,
          views: Number(st.viewCount || 0),
          likes: Number(st.likeCount || 0),
          comments: Number(st.commentCount || 0),
          fetchedAt: new Date().toISOString(),
        };
        console.log(`Métricas YT (${videoId}): ${metrics.views} vistas | ${metrics.likes} likes | ${metrics.comments} comentarios`);
      }
    } catch (err) {
      console.warn(`[!] No se pudieron leer estadísticas de YouTube (${err.message}).`);
      if (/insufficient authentication scopes/i.test(err.message)) {
        console.warn('    -> Agregá el scope "https://www.googleapis.com/auth/youtube.force-ssl" al generar tu YOUTUBE_REFRESH_TOKEN.');
      }
    }

    // 2. Comment votes (A vs B weighted by likes)
    try {
      const commRes = await youtube.commentThreads.list({
        part: ['snippet'],
        videoId,
        maxResults: 100,
        order: 'relevance',
      });
      const items = commRes.data.items || [];
      for (const item of items) {
        const top = item.snippet && item.snippet.topLevelComment && item.snippet.topLevelComment.snippet;
        if (!top) continue;
        const vote = parseCommentVote(top.textOriginal || top.textDisplay || '');
        const likeWeight = 1 + Math.min(20, Number(top.likeCount || 0) * 0.5);
        if (vote === 'A') {
          votesA += 1;
          weightedA += likeWeight;
        } else if (vote === 'B') {
          votesB += 1;
          weightedB += likeWeight;
        }
      }
      reason = votesA + votesB === 0 ? 'zero_comments_risky_tiebreak' : (weightedA === weightedB ? 'tie_risky_tiebreak' : 'audience_vote');
    } catch (err) {
      console.warn(`[!] No se pudieron leer comentarios de YouTube (${err.message}). Usando opción más arriesgada (${riskyFallback}).`);
      reason = 'api_scope_or_error_risky_fallback';
    }
  } else {
    console.warn('[!] Faltan credenciales OAuth de YouTube en .env. Usando opción más arriesgada.');
  }

  let winningChoice;
  if (weightedA > weightedB) {
    winningChoice = 'A';
  } else if (weightedB > weightedA) {
    winningChoice = 'B';
  } else {
    winningChoice = riskyFallback;
  }

  const voteBreakdown = {
    videoId,
    votesA,
    votesB,
    weightedA: Number(weightedA.toFixed(1)),
    weightedB: Number(weightedB.toFixed(1)),
    winningChoice,
    riskyFallback,
    reason,
    checkedAt: new Date().toISOString(),
  };

  console.log(
    `Resultado votación: A=${votesA} (peso ${voteBreakdown.weightedA}) vs B=${votesB} (peso ${voteBreakdown.weightedB}) -> Ganadora: ${winningChoice} (${reason})`
  );

  if (checkOnly) {
    console.log('[CHECK-ONLY] No se modificó data/campaign-state.json.');
    return { state, winningChoice, voteBreakdown, metrics };
  }

  let nextState = {
    ...state,
    lastPublishedVideoId: videoId,
    lastMetrics: metrics,
    voteBreakdown,
  };

  // Advance campaign cursor ONLY if the current episode in campaign-state was already published!
  if (isCurrentEpisodePublished) {
    const epDef = currentSeason.episodes.find((e) => e.ep === state.episodeNumber);
    const wasFinale = Boolean(epDef && epDef.isSeasonFinale);
    const historyArr = Array.isArray(state.history) ? [...state.history] : [];
    historyArr.push({
      day: state.currentDay || 1,
      seasonId: state.seasonId,
      episodeNumber: state.episodeNumber,
      storySlug: currentSlug,
      videoId,
      winningChoice: wasFinale ? null : winningChoice,
      metrics,
      recordedAt: new Date().toISOString(),
    });
    nextState.history = historyArr;
    nextState = advanceCampaignCursor(nextState, roadmap, winningChoice, wasFinale);
    console.log(
      `[CAMPAIGN AVANZADA] Próximo episodio -> Día ${nextState.currentDay}/30: ${nextState.seasonId} "${nextState.seasonTitle}" Ep.${nextState.episodeNumber} (prevChoice: ${nextState.previousChoice ?? 'inicio'})`
    );
  } else {
    console.log(`[CAMPAIGN] ${currentSlug} todavía no fue publicado; se mantiene en ${state.seasonId} Ep.${state.episodeNumber}.`);
  }

  saveCampaignState(nextState);
  return { state: nextState, winningChoice, voteBreakdown, metrics };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  fetchWinningChoice().catch((err) => {
    console.error(`[ERROR] ${err.message}`);
    process.exit(1);
  });
}
