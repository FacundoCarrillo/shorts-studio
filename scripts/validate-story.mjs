import { pathToFileURL } from 'node:url';

// Reglas estrictas de retención y ritmo: "Bruno vs. Reglas de Supervivencia"
export const RULES = {
  minScenes: 16,
  maxScenes: 18,
  minWords: 85,
  maxWords: 122,
  maxWordsPerScene: 13,
  minLocations: 3,
  protagonist: 'bruno',
  wideCameras: ['wide', 'pan-left', 'pan-right', 'low-angle', 'orbit-left', 'orbit-right'],
  closeCameras: ['closeup', 'crash-zoom-in', 'camera-shake', 'dramatic-zoom'],
  forbiddenOpeners: [
    /^un\s+d[ií]a\b/i,
    /^hab[ií]a\s+una\s+vez\b/i,
    /^bruno\s+(estaba|acept[oó]|decidi[oó]|era)\b/i,
  ],
};

export function countWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

export function validateStory(story) {
  const errors = [];
  const warnings = [];
  const scenes = story.scenes || [];

  const isSabiasQue = story.channel === 'sabiasque' || story.visualTheme === 'sabiasque-3d';
  const isQps = story.channel === 'qps' || Boolean(story.simulation);
  const minScenes = isSabiasQue ? 4 : isQps ? 10 : RULES.minScenes;
  const maxScenes = isSabiasQue ? 8 : RULES.maxScenes;
  const minW = isSabiasQue ? 42 : isQps ? 95 : RULES.minWords;
  const maxW = isSabiasQue ? 74 : isQps ? 138 : RULES.maxWords;
  const minLocs = isSabiasQue ? 1 : RULES.minLocations;

  if (scenes.length < minScenes || scenes.length > maxScenes) {
    errors.push(`Debe tener entre ${minScenes} y ${maxScenes} micro-escenas (tiene ${scenes.length}).`);
  }

  const totalWords = scenes.reduce((acc, s) => acc + countWords(s.text), 0);
  if (totalWords < minW || totalWords > maxW) {
    errors.push(`El guion debe tener ${minW}-${maxW} palabras para durar ${isSabiasQue ? '18-22s' : '38-45s'} (tiene ${totalWords}).`);
  }

  // Mandatory 0:00 hook rule: no slow intros like "Un día Bruno..."
  const firstText = String((scenes[0] && scenes[0].text) || '').trim();
  for (const rx of RULES.forbiddenOpeners) {
    if (rx.test(firstText)) {
      errors.push(`Gancho 0:00 inválido ("${firstText}"): prohibido empezar con introducciones lentas; arrancá directo con la regla o peligro.`);
    }
  }

  const locations = new Set(scenes.map((s) => s.env).filter(Boolean));
  if (locations.size < minLocs) {
    errors.push(`Cada video debe usar al menos ${minLocs} locaciones distintas (usa ${locations.size}: ${[...locations].join(', ')}).`);
  }

  if (isSabiasQue) {
    const badges = story.sabiasque && story.sabiasque.techBadges;
    if (!Array.isArray(badges) || badges.length < 4) {
      errors.push(`El formato sabiasque requiere al menos 4 techBadges (tiene ${Array.isArray(badges) ? badges.length : 0}).`);
    }
  }

  const hasWide = scenes.some((s) => RULES.wideCameras.includes(s.camera));
  const hasClose = scenes.some((s) => RULES.closeCameras.includes(s.camera));
  if (!hasWide || !hasClose) {
    errors.push('Debe alternar planos generales (wide/pan/low-angle) con primeros planos expresivos (closeup/camera-shake).');
  }

  scenes.forEach((s, i) => {
    const n = i + 1;
    const w = countWords(s.text);
    if (w > RULES.maxWordsPerScene) {
      warnings.push(`Escena ${n} (${s.id}) tiene ${w} palabras: puede superar ~2.5 s por corte.`);
    }
    (s.actors || []).forEach((a) => {
      if (a.role === 'dad') errors.push(`Escena ${n}: usar role 'bruno' (no 'dad').`);
    });
  });

  const isRoblox = story.visualTheme === 'roblox' || isQps;
  const protagonistRole = isSabiasQue ? 'dummy' : isRoblox ? 'roblox_hero' : RULES.protagonist;
  const brunoScenes = scenes.filter((s) =>
    (s.actors || []).some((a) => a.role === protagonistRole || ((isRoblox || isSabiasQue) && a.role))
  ).length;
  if (brunoScenes < Math.ceil(scenes.length * 0.6)) {
    errors.push(`${isSabiasQue ? 'El muñeco 3D' : isRoblox ? 'El avatar Roblox' : 'Bruno'} debe aparecer en al menos el 60% de las escenas (aparece en ${brunoScenes}/${scenes.length}).`);
  }

  if (story.choice) {
    if (!story.choice.question || !story.choice.optionA || !story.choice.optionB) {
      errors.push("El objeto 'choice' debe incluir question, optionA y optionB.");
    }
  }

  if (story.publish) {
    const { youtubeTitle, socialCaption, hashtags } = story.publish;
    if (!youtubeTitle || youtubeTitle.length > 60) {
      errors.push(`publish.youtubeTitle debe tener máximo 60 caracteres (tiene ${(youtubeTitle || '').length}).`);
    }
    if (youtubeTitle && !/#Shorts\b/i.test(youtubeTitle)) {
      errors.push("publish.youtubeTitle debe incluir '#Shorts'.");
    }
    if (!socialCaption || !socialCaption.trim()) {
      errors.push('publish.socialCaption no puede estar vacío.');
    }
    if (!Array.isArray(hashtags) || hashtags.length !== 5) {
      errors.push(`publish.hashtags debe tener exactamente 5 etiquetas (tiene ${Array.isArray(hashtags) ? hashtags.length : 0}).`);
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    stats: {
      scenes: scenes.length,
      totalWords,
      brunoScenes,
      locations: [...locations],
    },
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { STORY } = await import('../src/story/current-story.mjs');
  const r = validateStory(STORY);
  const isSabiasQue = STORY.visualTheme === 'sabiasque-3d' || STORY.channel === 'sabiasque';
  const isRoblox = STORY.visualTheme === 'roblox' || STORY.channel === 'qps';
  const themeLabel = isSabiasQue ? 'sabiasque-3d' : isRoblox ? 'roblox-3d' : '2.5d-bruno';
  console.log(
    `Guion: "${STORY.title}" | tema: ${themeLabel} | escenas: ${r.stats.scenes} | palabras: ${r.stats.totalWords} | Protagonista: ${r.stats.brunoScenes}/${r.stats.scenes} | locaciones (${r.stats.locations.length}): ${r.stats.locations.join(', ')}`
  );
  r.warnings.forEach((w) => console.warn(`  [!] ${w}`));
  r.errors.forEach((e) => console.error(`  [X] ${e}`));
  if (!r.ok) process.exit(1);
  console.log(
    isSabiasQue
      ? '  [OK] Guion válido para "¿Sabías Que...?" (Minimalista 3D + 18-22s + humor absurdo).'
      : isRoblox
        ? '  [OK] Guion válido para "¿Qué Pasaría Si...?" (Roblox 3D + 38-45s + gancho 0:00).'
        : '  [OK] Guion válido para "Bruno vs. Reglas de Supervivencia" (38-45s + gancho 0:00).'
  );
}
