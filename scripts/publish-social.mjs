import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import 'dotenv/config';
import { google } from 'googleapis';
import { loadCampaignState, saveCampaignState } from './campaign-manager.mjs';
import { compileSeason } from './compile-season.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const PUBLISH_META_PATH = path.join(ROOT, 'src', 'data', 'publish-meta.json');
const QPS_STATE_PATH = path.join(ROOT, 'data', 'qps-state.json');
const SQ_STATE_PATH = path.join(ROOT, 'data', 'sabiasque-state.json');

const args = process.argv.slice(2);
const DRY_RUN = args.includes('--dry-run');
const FORCE = args.includes('--force');

function resolveChannel(meta) {
  const flag = args.find((a) => a.startsWith('--channel='));
  const raw = flag ? flag.slice('--channel='.length).trim().toLowerCase() : (meta && meta.channel) || 'bruno';
  if (raw === 'qps') return 'qps';
  if (raw === 'sabiasque') return 'sabiasque';
  return 'bruno';
}

function getHistoryPath(channel) {
  if (channel === 'sabiasque') return path.join(ROOT, 'data', 'published-history-sabiasque.json');
  if (channel === 'qps') return path.join(ROOT, 'data', 'published-history-qps.json');
  return path.join(ROOT, 'data', 'published-history.json');
}

function parseTargetPlatforms() {
  const flag = args.find((a) => a.startsWith('--platforms='));
  const raw = flag
    ? flag.slice('--platforms='.length)
    : (process.env.PUBLISH_PLATFORMS || 'youtube,instagram,tiktok');
  return raw
    .split(',')
    .map((p) => p.trim().toLowerCase())
    .filter((p) => ['youtube', 'instagram', 'tiktok'].includes(p));
}

function sha256File(filePath) {
  const hash = crypto.createHash('sha256');
  hash.update(fs.readFileSync(filePath));
  return hash.digest('hex');
}

function loadHistory(historyPath) {
  fs.mkdirSync(path.dirname(historyPath), { recursive: true });
  if (!fs.existsSync(historyPath)) {
    return { version: 1, entries: [] };
  }
  const parsed = JSON.parse(fs.readFileSync(historyPath, 'utf8'));
  if (!Array.isArray(parsed.entries)) parsed.entries = [];
  return parsed;
}

function saveHistory(historyPath, history) {
  fs.mkdirSync(path.dirname(historyPath), { recursive: true });
  fs.writeFileSync(historyPath, JSON.stringify(history, null, 2));
}

function isAlreadyPublished(history, storySlug, videoSha256, platform) {
  return history.entries.some((entry) => {
    const sameVideo = entry.storySlug === storySlug || entry.videoSha256 === videoSha256;
    if (!sameVideo) return false;
    const p = entry.platforms && entry.platforms[platform];
    return p && p.status === 'published';
  });
}

function getYoutubeCredentials(channel = 'bruno') {
  const clientId = (process.env.YOUTUBE_CLIENT_ID || '').trim();
  const clientSecret = (process.env.YOUTUBE_CLIENT_SECRET || '').trim();
  const tokenEnvName =
    channel === 'sabiasque'
      ? 'YOUTUBE_REFRESH_TOKEN_SABIASQUE'
      : channel === 'qps'
        ? 'YOUTUBE_REFRESH_TOKEN_QPS'
        : 'YOUTUBE_REFRESH_TOKEN';
  const refreshToken = (process.env[tokenEnvName] || '').trim();
  return {
    ready: Boolean(clientId && clientSecret && refreshToken),
    tokenEnvName,
    clientId,
    clientSecret,
    refreshToken,
    privacyStatus: (process.env.YOUTUBE_PRIVACY_STATUS || 'public').trim(),
    categoryId: (process.env.YOUTUBE_CATEGORY_ID || '24').trim(),
  };
}

function getBridgeConfig() {
  const webhookUrl = (process.env.SOCIAL_BRIDGE_WEBHOOK_URL || '').trim();
  const apiKey = (process.env.SOCIAL_BRIDGE_API_KEY || '').trim();
  return {
    ready: Boolean(webhookUrl),
    webhookUrl,
    apiKey,
  };
}

function getNativeInstagramConfig() {
  const igUserId = (process.env.IG_USER_ID || '').trim();
  const accessToken = (process.env.IG_ACCESS_TOKEN || '').trim();
  const publicVideoBaseUrl = (process.env.PUBLIC_VIDEO_BASE_URL || '').trim().replace(/\/+$/, '');
  return {
    ready: Boolean(igUserId && accessToken && publicVideoBaseUrl),
    igUserId,
    accessToken,
    publicVideoBaseUrl,
  };
}

function getNativeTiktokConfig() {
  const accessToken = (process.env.TIKTOK_ACCESS_TOKEN || '').trim();
  const privacyLevel = (process.env.TIKTOK_PRIVACY_LEVEL || 'PUBLIC_TO_EVERYONE').trim();
  return {
    ready: Boolean(accessToken),
    accessToken,
    privacyLevel,
  };
}

// ==================== 1. YOUTUBE SHORTS (Data API v3 OAuth2) ====================
async function publishToYoutube(meta, videoPath, ytCfg) {
  const oauth2Client = new google.auth.OAuth2(ytCfg.clientId, ytCfg.clientSecret);
  oauth2Client.setCredentials({ refresh_token: ytCfg.refreshToken });

  const youtube = google.youtube({ version: 'v3', auth: oauth2Client });
  const description = `${meta.socialCaption}\n\n${meta.hashtags.join(' ')}`;
  const tags = meta.hashtags.map((h) => h.replace(/^#/, ''));

  const res = await youtube.videos.insert({
    part: ['snippet', 'status'],
    requestBody: {
      snippet: {
        title: meta.youtubeTitle,
        description,
        tags,
        categoryId: ytCfg.categoryId,
        defaultLanguage: 'es',
      },
      status: {
        privacyStatus: ytCfg.privacyStatus,
        selfDeclaredMadeForKids: false,
      },
    },
    media: {
      mimeType: 'video/mp4',
      body: fs.createReadStream(videoPath),
    },
  });

  const videoId = res.data && res.data.id;
  let commentResult = null;

  // Automatically post the first engagement comment on YouTube Shorts
  if (videoId) {
    const commentText = meta.autoComment
      ? meta.autoComment
      : meta.isSeasonFinale
        ? '🔥 ¡Final de temporada! ¿Qué nota le ponés del 1 al 10? Mañana a las 19:00 arranca la nueva temporada.'
        : '👇 Comentá A o B. Mañana a las 19:00 animo la opción más votada.';
    try {
      const cRes = await youtube.commentThreads.insert({
        part: ['snippet'],
        requestBody: {
          snippet: {
            videoId,
            topLevelComment: {
              snippet: {
                textOriginal: commentText,
              },
            },
          },
        },
      });
      commentResult = {
        status: 'posted',
        commentId: cRes.data && cRes.data.id,
        text: commentText,
      };
      console.log(`  [OK] Primer comentario publicado automáticamente en YouTube (${commentResult.commentId})`);
    } catch (err) {
      commentResult = { status: 'skipped', reason: err.message };
      console.warn(`  [!] Video subido OK, pero no se pudo publicar el comentario automático (${err.message}).`);
      if (/insufficient authentication scopes/i.test(err.message)) {
        console.warn('      -> Agregá el scope "https://www.googleapis.com/auth/youtube.force-ssl" en tu YOUTUBE_REFRESH_TOKEN.');
      }
    }
  }

  return {
    status: 'published',
    channel: 'youtube_api_v3',
    videoId,
    url: videoId ? `https://youtube.com/shorts/${videoId}` : null,
    autoComment: commentResult,
    publishedAt: new Date().toISOString(),
  };
}

// ==================== 2. INSTAGRAM REELS NATIVO (Meta Graph API) ====================
async function publishToInstagramNative(meta, videoPath, igCfg) {
  const fileName = path.basename(videoPath);
  const videoUrl = `${igCfg.publicVideoBaseUrl}/${encodeURIComponent(fileName)}`;
  const caption = `${meta.socialCaption}\n\n${meta.hashtags.join(' ')}`;

  const createParams = new URLSearchParams({
    media_type: 'REELS',
    video_url: videoUrl,
    caption,
    share_to_feed: 'true',
    access_token: igCfg.accessToken,
  });

  const createRes = await fetch(`https://graph.facebook.com/v21.0/${igCfg.igUserId}/media`, {
    method: 'POST',
    body: createParams,
  });
  const createJson = await createRes.json();
  if (!createRes.ok || !createJson.id) {
    throw new Error(`Instagram media create failed: ${JSON.stringify(createJson)}`);
  }

  const creationId = createJson.id;
  // Poll container processing status (up to ~60s)
  for (let attempt = 0; attempt < 15; attempt++) {
    await new Promise((r) => setTimeout(r, 4000));
    const statusRes = await fetch(
      `https://graph.facebook.com/v21.0/${creationId}?fields=status_code&access_token=${encodeURIComponent(igCfg.accessToken)}`
    );
    const statusJson = await statusRes.json();
    if (statusJson.status_code === 'FINISHED') break;
    if (statusJson.status_code === 'ERROR') {
      throw new Error(`Instagram processing error: ${JSON.stringify(statusJson)}`);
    }
  }

  const publishParams = new URLSearchParams({
    creation_id: creationId,
    access_token: igCfg.accessToken,
  });
  const pubRes = await fetch(`https://graph.facebook.com/v21.0/${igCfg.igUserId}/media_publish`, {
    method: 'POST',
    body: publishParams,
  });
  const pubJson = await pubRes.json();
  if (!pubRes.ok || !pubJson.id) {
    throw new Error(`Instagram media publish failed: ${JSON.stringify(pubJson)}`);
  }

  return {
    status: 'published',
    channel: 'instagram_graph_api',
    mediaId: pubJson.id,
    publishedAt: new Date().toISOString(),
  };
}

// ==================== 3. TIKTOK NATIVO (Content Posting API v2) ====================
async function publishToTiktokNative(meta, videoPath, ttCfg) {
  const videoBytes = fs.readFileSync(videoPath);
  const title = `${meta.socialCaption} ${meta.hashtags.join(' ')}`.slice(0, 2200);

  const initRes = await fetch('https://open.tiktokapis.com/v2/post/publish/video/init/', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${ttCfg.accessToken}`,
      'Content-Type': 'application/json; charset=UTF-8',
    },
    body: JSON.stringify({
      post_info: {
        title,
        privacy_level: ttCfg.privacyLevel,
        disable_duet: false,
        disable_comment: false,
        disable_stitch: false,
      },
      source_info: {
        source: 'FILE_UPLOAD',
        video_size: videoBytes.length,
        chunk_size: videoBytes.length,
        total_chunk_count: 1,
      },
    }),
  });
  const initJson = await initRes.json();
  const uploadUrl = initJson.data && initJson.data.upload_url;
  const publishId = initJson.data && initJson.data.publish_id;
  if (!initRes.ok || !uploadUrl) {
    throw new Error(`TikTok init failed: ${JSON.stringify(initJson)}`);
  }

  const putRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: {
      'Content-Type': 'video/mp4',
      'Content-Length': String(videoBytes.length),
      'Content-Range': `bytes 0-${videoBytes.length - 1}/${videoBytes.length}`,
    },
    body: videoBytes,
  });
  if (!putRes.ok) {
    throw new Error(`TikTok binary upload failed: HTTP ${putRes.status}`);
  }

  return {
    status: 'published',
    channel: 'tiktok_content_api_v2',
    publishId,
    publishedAt: new Date().toISOString(),
  };
}

// ==================== 4. SOCIAL BRIDGE WEBHOOK (n8n / Upload-Post / Ayrshare) ====================
async function publishViaSocialBridge(meta, videoPath, platforms, bridgeCfg) {
  const videoBytes = fs.readFileSync(videoPath);
  const fullCaption = `${meta.socialCaption}\n\n${meta.hashtags.join(' ')}`;

  const form = new FormData();
  form.append('video', new Blob([videoBytes], { type: 'video/mp4' }), path.basename(videoPath));
  form.append('storySlug', meta.storySlug);
  form.append('title', meta.youtubeTitle);
  form.append('socialCaption', meta.socialCaption);
  form.append('fullCaption', fullCaption);
  form.append('hashtags', JSON.stringify(meta.hashtags));
  form.append('platforms', JSON.stringify(platforms));

  const headers = {};
  if (bridgeCfg.apiKey) {
    headers.Authorization = `Bearer ${bridgeCfg.apiKey}`;
    headers['X-API-Key'] = bridgeCfg.apiKey;
  }

  const res = await fetch(bridgeCfg.webhookUrl, {
    method: 'POST',
    headers,
    body: form,
  });
  const bodyText = await res.text();
  if (!res.ok) {
    throw new Error(`Social bridge webhook HTTP ${res.status}: ${bodyText.slice(0, 300)}`);
  }

  let parsed = null;
  try {
    parsed = JSON.parse(bodyText);
  } catch {
    parsed = { raw: bodyText.slice(0, 300) };
  }

  return {
    status: 'published',
    channel: 'social_bridge_webhook',
    response: parsed,
    publishedAt: new Date().toISOString(),
  };
}

// ==================== MAIN ====================
async function main() {
  if (!fs.existsSync(PUBLISH_META_PATH)) {
    throw new Error(`No existe ${PUBLISH_META_PATH}. Ejecutá primero el generador de audio/metadatos.`);
  }

  const meta = JSON.parse(fs.readFileSync(PUBLISH_META_PATH, 'utf8'));
  const channel = resolveChannel(meta);
  const historyPath = getHistoryPath(channel);
  const videoPath = path.resolve(
    ROOT,
    meta.videoPath ||
      (channel === 'sabiasque'
        ? `out/sabiasque/${meta.storySlug}.mp4`
        : channel === 'qps'
          ? `out/qps/${meta.storySlug}.mp4`
          : `out/${meta.storySlug}.mp4`)
  );
  if (!fs.existsSync(videoPath)) {
    throw new Error(`No existe el video renderizado: ${videoPath}`);
  }

  const targetPlatforms = parseTargetPlatforms();
  const videoSha256 = sha256File(videoPath);
  const videoSizeMb = (fs.statSync(videoPath).size / (1024 * 1024)).toFixed(2);
  const history = loadHistory(historyPath);

  const ytCfg = getYoutubeCredentials(channel);
  const bridgeCfg = getBridgeConfig();
  const igNativeCfg = getNativeInstagramConfig();
  const ttNativeCfg = getNativeTiktokConfig();

  console.log(`=== AGENTE PUBLICADOR [${channel.toUpperCase()}] ${DRY_RUN ? '(DRY-RUN)' : '(LIVE)'} ===`);
  console.log(`Canal:       ${channel} (historial: ${path.relative(ROOT, historyPath)})`);
  console.log(`Historia:    ${meta.storySlug}`);
  console.log(`Video MP4:   ${videoPath} (${videoSizeMb} MB | sha256:${videoSha256.slice(0, 12)})`);
  console.log(`YT Title:    ${meta.youtubeTitle} (${meta.youtubeTitle.length} chars)`);
  console.log(`Caption:     ${meta.socialCaption}`);
  console.log(`Hashtags:    ${meta.hashtags.join(' ')}`);
  console.log(`Plataformas: ${targetPlatforms.join(', ')}`);
  console.log('');

  // Duplicate filtering against channel-specific published-history JSON
  const pendingPlatforms = [];
  for (const platform of targetPlatforms) {
    if (!FORCE && isAlreadyPublished(history, meta.storySlug, videoSha256, platform)) {
      console.log(`  [SKIP] ${platform}: ya figura publicado en ${path.relative(ROOT, historyPath)} (usá --force para republicar).`);
    } else {
      pendingPlatforms.push(platform);
    }
  }

  if (pendingPlatforms.length === 0) {
    console.log('\nNo hay plataformas pendientes: esta historia ya fue publicada en todos los canales.');
    return;
  }

  // DRY-RUN MODE
  if (DRY_RUN) {
    console.log('Estado de integraciones (.env):');
    console.log(`  - YouTube Data API v3 (OAuth2): ${ytCfg.ready ? `CONFIGURADA (${ytCfg.tokenEnvName})` : `FALTA .env (YOUTUBE_CLIENT_ID / SECRET / ${ytCfg.tokenEnvName})`}`);
    console.log(`  - Social Bridge Webhook:        ${bridgeCfg.ready ? `CONFIGURADO (${bridgeCfg.webhookUrl})` : 'FALTA .env (SOCIAL_BRIDGE_WEBHOOK_URL / API_KEY)'}`);
    console.log(`  - Instagram Nativo (opcional):  ${igNativeCfg.ready ? 'CONFIGURADO' : 'inactivo (usará Social Bridge si está configurado)'}`);
    console.log(`  - TikTok Nativo (opcional):     ${ttNativeCfg.ready ? 'CONFIGURADO' : 'inactivo (usará Social Bridge si está configurado)'}`);

    console.log('\nAcciones simuladas (no se realiza ninguna subida real ni se modifica published-history.json):');
    if (pendingPlatforms.includes('youtube')) {
      console.log(`  [DRY-RUN] YouTube Shorts -> title="${meta.youtubeTitle}", privacy="${ytCfg.privacyStatus}", tags=${JSON.stringify(meta.hashtags)}`);
    }
    for (const p of ['instagram', 'tiktok']) {
      if (!pendingPlatforms.includes(p)) continue;
      const route = p === 'instagram' && igNativeCfg.ready
        ? 'Meta Graph API nativa'
        : p === 'tiktok' && ttNativeCfg.ready
          ? 'TikTok Content API v2 nativa'
          : 'SOCIAL_BRIDGE_WEBHOOK_URL (multipart MP4 + caption)';
      console.log(`  [DRY-RUN] ${p} -> vía ${route}`);
    }

    console.log('\n[DRY-RUN OK] Flujo completo verificado. Cargá tus credenciales en .env y ejecutá `npm run pipeline:live` para publicar.');
    return;
  }

  // LIVE UPLOAD MODE
  const results = {};
  const errors = [];

  // 1. YouTube Shorts
  if (pendingPlatforms.includes('youtube')) {
    if (!ytCfg.ready) {
      errors.push(`youtube: faltan YOUTUBE_CLIENT_ID, YOUTUBE_CLIENT_SECRET o ${ytCfg.tokenEnvName} en .env`);
    } else {
      try {
        console.log('Subiendo a YouTube Shorts (Data API v3)...');
        results.youtube = await publishToYoutube(meta, videoPath, ytCfg);
        console.log(`  [OK] YouTube publicado -> ${results.youtube.url || results.youtube.videoId}`);
      } catch (err) {
        errors.push(`youtube: ${err.message}`);
      }
    }
  }

  // 2. Instagram & TikTok (native if tokens present, otherwise via Social Bridge Webhook)
  const bridgeTargets = [];
  if (pendingPlatforms.includes('instagram')) {
    if (igNativeCfg.ready) {
      try {
        console.log('Publicando en Instagram Reels (Graph API nativa)...');
        results.instagram = await publishToInstagramNative(meta, videoPath, igNativeCfg);
        console.log(`  [OK] Instagram Reels publicado -> mediaId ${results.instagram.mediaId}`);
      } catch (err) {
        errors.push(`instagram (nativo): ${err.message}`);
      }
    } else {
      bridgeTargets.push('instagram');
    }
  }

  if (pendingPlatforms.includes('tiktok')) {
    if (ttNativeCfg.ready) {
      try {
        console.log('Publicando en TikTok (Content Posting API v2 nativa)...');
        results.tiktok = await publishToTiktokNative(meta, videoPath, ttNativeCfg);
        console.log(`  [OK] TikTok publicado -> publishId ${results.tiktok.publishId}`);
      } catch (err) {
        errors.push(`tiktok (nativo): ${err.message}`);
      }
    } else {
      bridgeTargets.push('tiktok');
    }
  }

  if (bridgeTargets.length > 0) {
    if (!bridgeCfg.ready) {
      errors.push(`${bridgeTargets.join(', ')}: falta SOCIAL_BRIDGE_WEBHOOK_URL (o tokens nativos) en .env`);
    } else {
      try {
        console.log(`Enviando MP4 + caption a Social Bridge Webhook (${bridgeTargets.join(', ')})...`);
        const bridgeRes = await publishViaSocialBridge(meta, videoPath, bridgeTargets, bridgeCfg);
        for (const p of bridgeTargets) {
          results[p] = { ...bridgeRes };
        }
        console.log(`  [OK] Social Bridge completado para: ${bridgeTargets.join(', ')}`);
      } catch (err) {
        errors.push(`social_bridge (${bridgeTargets.join(', ')}): ${err.message}`);
      }
    }
  }

  // Persist successful uploads in data/published-history.json
  const publishedNow = Object.keys(results);
  if (publishedNow.length > 0) {
    let entry = history.entries.find((e) => e.storySlug === meta.storySlug && e.videoSha256 === videoSha256);
    if (!entry) {
      entry = {
        storySlug: meta.storySlug,
        storyTitle: meta.storyTitle,
        videoSha256,
        youtubeTitle: meta.youtubeTitle,
        firstPublishedAt: new Date().toISOString(),
        platforms: {},
      };
      history.entries.push(entry);
    }
    entry.lastPublishedAt = new Date().toISOString();
    entry.platforms = { ...entry.platforms, ...results };
    saveHistory(historyPath, history);
    console.log(`\nRegistro actualizado en ${historyPath} (${publishedNow.join(', ')}).`);

    if (channel === 'sabiasque') {
      const sqState = fs.existsSync(SQ_STATE_PATH)
        ? JSON.parse(fs.readFileSync(SQ_STATE_PATH, 'utf8'))
        : { channel: 'sabiasque', channelTitle: '¿Sabías Que...?', currentEpisodeIndex: 0, totalCompleted: 0, history: [] };
      sqState.currentEpisodeIndex = (sqState.currentEpisodeIndex || 0) + 1;
      sqState.totalCompleted = (sqState.totalCompleted || 0) + 1;
      sqState.lastPublishedVideoId = (results.youtube && results.youtube.videoId) || sqState.lastPublishedVideoId;
      sqState.history = Array.isArray(sqState.history) ? sqState.history : [];
      sqState.history.push({
        episodeNumber: meta.episodeNumber,
        storySlug: meta.storySlug,
        videoId: results.youtube && results.youtube.videoId,
        publishedAt: new Date().toISOString(),
      });
      sqState.updatedAt = new Date().toISOString();
      fs.writeFileSync(SQ_STATE_PATH, JSON.stringify(sqState, null, 2));
      console.log(`Estado SABIASQUE actualizado -> próximo episodio #${sqState.currentEpisodeIndex + 1}`);
    } else if (channel === 'qps') {
      // Advance QPS episode pointer independently without touching Bruno's campaign-state!
      const qpsState = fs.existsSync(QPS_STATE_PATH)
        ? JSON.parse(fs.readFileSync(QPS_STATE_PATH, 'utf8'))
        : { channel: 'qps', channelTitle: '¿Qué Pasaría Si...?', currentEpisodeIndex: 0, totalCompleted: 0, history: [] };
      qpsState.currentEpisodeIndex = (qpsState.currentEpisodeIndex || 0) + 1;
      qpsState.totalCompleted = (qpsState.totalCompleted || 0) + 1;
      qpsState.lastPublishedVideoId = (results.youtube && results.youtube.videoId) || qpsState.lastPublishedVideoId;
      qpsState.history = Array.isArray(qpsState.history) ? qpsState.history : [];
      qpsState.history.push({
        episodeNumber: meta.episodeNumber,
        storySlug: meta.storySlug,
        videoId: results.youtube && results.youtube.videoId,
        publishedAt: new Date().toISOString(),
      });
      qpsState.updatedAt = new Date().toISOString();
      fs.writeFileSync(QPS_STATE_PATH, JSON.stringify(qpsState, null, 2));
      console.log(`Estado QPS actualizado -> próximo episodio #${qpsState.currentEpisodeIndex + 1}`);
    } else {
      // Update Bruno campaign-state with latest video & trigger 1920x1080 season compilation after Episode 6!
      const campaign = loadCampaignState();
      const epVideos = Array.isArray(campaign.seasonEpisodeVideos) ? [...campaign.seasonEpisodeVideos] : [];
      const relPath = path.relative(ROOT, videoPath).replace(/\\/g, '/');
      if (!epVideos.includes(relPath)) epVideos.push(relPath);
      if (results.youtube && results.youtube.videoId) {
        campaign.lastPublishedVideoId = results.youtube.videoId;
      }
      campaign.seasonEpisodeVideos = epVideos;
      saveCampaignState(campaign);

      if (meta.isSeasonFinale && meta.seasonId) {
        try {
          console.log(`\nTemporada ${meta.seasonId} completada (Ep. 6). Generando compilado horizontal 1920x1080...`);
          compileSeason(meta.seasonId);
        } catch (err) {
          console.warn(`[!] No se pudo generar el compilado de temporada ${meta.seasonId}: ${err.message}`);
        }
      }
    }
  }

  if (errors.length > 0) {
    console.error('\nErrores durante la publicación:');
    errors.forEach((e) => console.error(`  [X] ${e}`));
    process.exit(1);
  }
}

main().catch((err) => {
  console.error(`[ERROR] ${err.message}`);
  process.exit(1);
});
