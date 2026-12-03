import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { loadCampaignState, parseChoiceArg } from './campaign-manager.mjs';
import { buildS01Episode } from '../data/episodes/s01-el-turno-nocturno.mjs';

const ROOT = path.resolve(import.meta.dirname, '..');
const ROADMAP_PATH = path.join(ROOT, 'data', 'season-roadmap.json');
const QPS_ROADMAP_PATH = path.join(ROOT, 'data', 'qps-roadmap.json');
const QPS_STATE_PATH = path.join(ROOT, 'data', 'qps-state.json');
const SQ_ROADMAP_PATH = path.join(ROOT, 'data', 'sabiasque-roadmap.json');
const SQ_STATE_PATH = path.join(ROOT, 'data', 'sabiasque-state.json');
const OUT_STORY_PATH = path.join(ROOT, 'src', 'story', 'current-story.mjs');

function parseChannelArg(argv) {
  const flag = argv.find((a) => a.startsWith('--channel='));
  const val = flag ? flag.slice('--channel='.length).trim().toLowerCase() : 'bruno';
  if (val === 'qps') return 'qps';
  if (val === 'sabiasque') return 'sabiasque';
  return 'bruno';
}

function loadQpsState() {
  if (!fs.existsSync(QPS_STATE_PATH)) {
    return { channel: 'qps', channelTitle: '¿Qué Pasaría Si...?', currentEpisodeIndex: 0, totalCompleted: 0, history: [] };
  }
  return JSON.parse(fs.readFileSync(QPS_STATE_PATH, 'utf8'));
}

function loadSabiasQueState() {
  if (!fs.existsSync(SQ_STATE_PATH)) {
    return { channel: 'sabiasque', channelTitle: '¿Sabías Que...?', currentEpisodeIndex: 0, totalCompleted: 0, history: [] };
  }
  return JSON.parse(fs.readFileSync(SQ_STATE_PATH, 'utf8'));
}

const DRONE_PRESETS = ['pull-back', 'fly-through', 'orbit-dron', 'aerial-reveal', 'crash-zoom'];

/**
 * Enforces strict visual coherence between Bruno's narration text and 3D character/prop rendering:
 * - Doppelganger / orange hoodie / same shirt -> variant: 'doppelganger' (never red-eyed shadow in street)
 * - Flashlight / key / phone mentions -> synchronized handProp on actor
 * - Empty night street -> removes stray shadow entity
 */
function enforceBrunoVisualCoherence(scenes = []) {
  return scenes.map((scene) => {
    const txt = String(scene.text || '').toLowerCase();
    const actors = Array.isArray(scene.actors) ? scene.actors.map((a) => ({ ...a })) : [];

    // Empty street check: never spawn red-eyed shadow entity if narration says street is empty
    if (scene.env === 'street-night' && /\b(no pasaba|vac[ií]a|nadie|sin un solo auto)\b/.test(txt)) {
      return { ...scene, actors: [] };
    }

    const mentionsDoppelganger = /\b(doble|id[eé]ntic|misma remera|buzo naranja|su propia cara)\b/.test(txt);
    const mentionsFlashlight = /\b(linterna|alumbr[oó]|haz de luz)\b/.test(txt);
    const mentionsKey = /\b(llave|llaves|cerradura)\b/.test(txt);
    const mentionsPhone = /\b(tel[eé]fono|celular|atendi[oó]|llamada)\b/.test(txt);

    const updatedActors = actors.map((actor, idx) => {
      if (idx > 0) return actor;
      const next = { ...actor };
      if (mentionsDoppelganger) {
        next.role = 'bruno';
        next.variant = 'doppelganger';
      }
      if (!next.handProp) {
        if (mentionsFlashlight || next.action === 'flashlight') {
          next.handProp = 'flashlight';
          next.action = 'flashlight';
        } else if (mentionsKey && (next.variant === 'doppelganger' || /\b(mostr[oó]|levant[oó])\b/.test(txt))) {
          next.handProp = 'key';
        } else if (mentionsPhone || next.action === 'phone') {
          next.handProp = 'phone';
        }
      }
      return next;
    });

    return { ...scene, actors: updatedActors };
  });
}

/**
 * Assigns a cinematic 3D drone cameraPreset to every micro-scene across all 3 channels
 * based on scene beat, environment, and action — strictly never repeating the same preset
 * on two consecutive scenes!
 */
function assignDroneCameraPresets(scenes = []) {
  let prevPreset = null;
  return scenes.map((scene, idx) => {
    const env = String(scene.env || '').toLowerCase();
    const beat = String(scene.beat || '').toLowerCase();
    const cam = String(scene.camera || '').toLowerCase();

    let preferred = 'orbit-dron';
    if (idx === 0) {
      preferred = beat === 'accion' ? 'pull-back' : 'crash-zoom';
    } else if (beat === 'remate' || beat === 'cierre' || beat === 'decision' || beat === 'giro' || cam === 'dramatic-zoom' || cam === 'camera-shake') {
      preferred = 'crash-zoom';
    } else if (
      env.includes('hallway') ||
      env.includes('street') ||
      env.includes('track') ||
      env.includes('runway') ||
      env.includes('subway') ||
      env.includes('disaster')
    ) {
      preferred = idx % 2 === 0 ? 'fly-through' : 'aerial-reveal';
    } else if (cam === 'closeup') {
      preferred = 'pull-back';
    } else if (cam === 'low-angle' || env.includes('space') || env.includes('ocean') || env.includes('city')) {
      preferred = 'aerial-reveal';
    } else if (cam === 'wide') {
      preferred = 'orbit-dron';
    } else {
      preferred = DRONE_PRESETS[idx % DRONE_PRESETS.length];
    }

    // Strict anti-repeat guard: never repeat the same drone move on two consecutive scenes
    if (preferred === prevPreset) {
      const nextIdx = (DRONE_PRESETS.indexOf(preferred) + 1) % DRONE_PRESETS.length;
      preferred = DRONE_PRESETS[nextIdx];
    }
    prevPreset = preferred;
    return { ...scene, cameraPreset: preferred };
  });
}

function buildSabiasQueStory(ep) {
  // Split technical intrusion neatly into 2 rhythmic chunks so badges pop smoothly
  const parts = String(ep.technicalIntrusion || '').split(/,\s*/);
  const mid = Math.max(1, Math.ceil(parts.length / 2));
  const techPart1 = parts.slice(0, mid).join(', ') + ',';
  const techPart2 = parts.slice(mid).join(', ');

  const scenes = [
    {
      id: 's01', beat: 'accion', mood: 'curious', sfx: 'tick',
      camera: 'closeup', env: ep.stagePreset || 'train-track',
      text: ep.everydayAction,
      actors: [{ role: 'dummy', pose: ep.dummyPose || 'standing', color: ep.dummyColor || '#60A5FA' }],
    },
    {
      id: 's02', beat: 'tecnico', mood: 'curious', sfx: 'whoosh',
      camera: 'wide', env: ep.stagePreset || 'train-track',
      text: techPart1,
      actors: [{ role: 'dummy', pose: ep.dummyPose || 'standing', color: ep.dummyColor || '#60A5FA' }],
    },
    {
      id: 's03', beat: 'tecnico', mood: 'tension', sfx: 'alarm',
      camera: 'wide', env: ep.stagePreset || 'train-track',
      text: techPart2,
      actors: [{ role: 'dummy', pose: ep.dummyPose || 'standing', color: ep.dummyColor || '#60A5FA' }],
    },
    {
      id: 's04', beat: 'remate', mood: 'twist', sfx: 'boom',
      camera: 'camera-shake', env: ep.stagePreset || 'train-track',
      text: ep.punchline,
      actors: [{ role: 'dummy', pose: ep.dummyPose || 'standing', color: ep.dummyColor || '#60A5FA' }],
    },
  ];

  const fullText = `${ep.everydayAction} ${ep.technicalIntrusion} ${ep.punchline}`;
  return {
    channel: 'sabiasque',
    visualTheme: 'sabiasque-3d',
    slug: ep.slug,
    title: ep.youtubeTitle.replace(/\s*#Shorts\b/gi, '').trim(),
    series: '¿Sabías Que...?',
    episodeNumber: ep.id,
    niche: '¿Sabías Que...?',
    protagonist: 'dummy',
    voice: { name: 'es-ES-AlvaroNeural', rate: '+12%', pitch: '-2Hz' },
    choice: null,
    sabiasque: {
      episodeId: ep.id,
      giantType: ep.giantType,
      stagePreset: ep.stagePreset,
      dummyPose: ep.dummyPose,
      dummyColor: ep.dummyColor,
      techBadges: ep.techBadges || [],
    },
    publish: {
      youtubeTitle: ep.youtubeTitle.slice(0, 60),
      socialCaption: `${fullText} Comentá qué máquina gigante querés ver mañana.`,
      autoComment: '👇 ¿Querés más datos científicos súper útiles? Comentá qué objeto gigante querés mañana.',
      hashtags: ['#Shorts', '#SabiasQue', '#Humor', '#DatosCuriosos', '#Animacion3D'],
    },
    scenes,
  };
}

function selectQpsRobloxWorlds(ep) {
  const txt = `${ep.slug || ''} ${ep.question || ''}`.toLowerCase();
  const cat = String(ep.category || '').toLowerCase();
  const isSpace =
    cat === 'espacio' ||
    /\b(espacio|agujero|sol|solar|luna|marte|venus|j[uú]piter|saturno|gravedad|asteroide|universo)\b/.test(txt);
  const isOcean = /\b(oc[eé]ano|oc[eé]anos|mar|tsunami|hielo|polo|fosa|marianas|llueve|lluvia)\b/.test(txt);
  const isNature =
    cat === 'naturaleza' ||
    /\b(insecto|insectos|abeja|[aá]rbol|bosque|ox[ií]geno|dinosaurio|animal|planta|selva)\b/.test(txt);
  const isDisaster =
    /\b(tierra\s+(deja|gira)|frena|terremoto|volc[aá]n|viento|tormenta|bomba|saltan|explosi[oó]n)\b/.test(txt);

  let spaceProp = 'blackhole';
  if (/\b(sol|solar|estrella|calor)\b/.test(txt)) spaceProp = 'sun';
  else if (/\b(j[uú]piter|saturno|marte|venus|luna)\b/.test(txt)) spaceProp = 'planet';

  let worlds;
  if (isSpace) {
    worlds = ['roblox-space', 'roblox-lab', 'roblox-space', 'roblox-disaster'];
  } else if (isOcean && !isDisaster) {
    worlds = ['roblox-ocean', 'roblox-nature', 'roblox-ocean', 'roblox-disaster'];
  } else if (isDisaster) {
    worlds = ['roblox-city', 'roblox-disaster', 'roblox-ocean', 'roblox-disaster'];
  } else if (isNature) {
    worlds = ['roblox-nature', 'roblox-city', 'roblox-nature', 'roblox-disaster'];
  } else {
    // Rotate indoor/outdoor worlds per episode ID so consecutive episodes never match!
    const presets = [
      ['roblox-house', 'roblox-school', 'roblox-city', 'roblox-lab'],
      ['roblox-lab', 'roblox-city', 'roblox-disaster', 'roblox-house'],
      ['roblox-school', 'roblox-nature', 'roblox-lab', 'roblox-city'],
      ['roblox-city', 'roblox-house', 'roblox-lab', 'roblox-disaster'],
    ];
    worlds = presets[Math.max(0, (ep.id || 1) - 1) % presets.length];
  }
  return { worlds, spaceProp, isSpace, isOcean, isNature, isDisaster };
}

function buildQpsStory(ep) {
  const [p0, p1, p2, p3] = ep.phases;
  const { worlds, spaceProp, isSpace, isOcean, isNature, isDisaster } = selectQpsRobloxWorlds(ep);
  const [w0, w1, w2, w3] = worlds;
  const epIdx = Math.max(0, (ep.id || 1) - 1);

  const hero = (emotion, action, pos = [0, 0, 0], rotationY = 0) => ({
    role: 'roblox_hero',
    position: pos,
    rotationY,
    scale: 1.0,
    emotion,
    action,
    headColor: '#FACC15',
    torsoColor: '#2563EB',
    legColor: '#16A34A',
    accessory: 'cap',
    turnToCamera: true,
  });

  const scientist = (emotion, action, pos = [1.4, 0, -0.25], rotationY = -0.3) => ({
    role: 'roblox_scientist',
    position: pos,
    rotationY,
    scale: 1.0,
    emotion,
    action,
    headColor: '#FACC15',
    torsoColor: '#E2E8F0',
    armColor: '#F8FAFC',
    legColor: '#1E293B',
    accessory: isSpace ? 'visor' : 'labcoat',
    turnToCamera: false,
  });

  const classmate = (emotion, action, pos = [1.4, 0, -0.2], rotationY = -0.3) => ({
    role: 'roblox_npc',
    position: pos,
    rotationY,
    scale: 0.98,
    emotion,
    action,
    headColor: '#FACC15',
    torsoColor: ['#F97316', '#06B6D4', '#A855F7', '#EC4899'][epIdx % 4],
    legColor: '#0F172A',
    accessory: ['hair', 'headphones', 'visor', 'cap'][(epIdx + 1) % 4],
    turnToCamera: false,
  });

  const monster = (emotion = 'monster', action = 'pointing', pos = [1.35, 0, -0.8], rotationY = -0.28) => ({
    role: 'roblox_monster',
    position: pos,
    rotationY,
    scale: 1.12,
    emotion,
    action,
    headColor: '#1E1B4B',
    torsoColor: '#DC2626',
    armColor: '#312E81',
    legColor: '#0F172A',
    accessory: 'horns',
    turnToCamera: false,
  });

  const makeHud = (phase, progressOverride = null) => ({
    simulation: true,
    milestoneIndex: phase.milestoneIndex,
    progress: progressOverride !== null ? progressOverride : phase.progress,
    metrics: phase.metrics,
  });

  const shortRule = ep.youtubeTitle.replace(/\s*#Shorts\b/gi, '').trim().toUpperCase();
  const metricCallout = (phase, fallback = '¡AL LÍMITE!') => {
    const m = phase.metrics && phase.metrics[0];
    return m ? `¡${m.label}: ${m.value}!` : fallback;
  };
  const metricSecond = (phase, fallback = '¡PELIGRO!') => {
    const m = (phase.metrics && phase.metrics[1]) || (phase.metrics && phase.metrics[0]);
    return m ? `${m.label}: ${m.value}` : fallback;
  };

  // Topic-specific dynamic chat bubbles (zero hardcoded Ep.1 text!)
  const introReaction = isSpace
    ? '¡Estamos en el espacio!'
    : isDisaster
      ? '¡Sentís ese temblor?!'
      : isOcean
        ? '¡Mirá el nivel del agua!'
        : isNature
          ? '¿Dónde está todo?!'
          : '¿En serio pasa eso?!';
  const midReaction = isSpace
    ? '¡Sin gravedad ni escape!'
    : isDisaster
      ? '¡TODO SALE VOLANDO!'
      : isOcean
        ? '¡VIENE UNA OLA GIGANTE!'
        : isNature
          ? '¡Colapsa el planeta!'
          : '¡Esto empeora rápido!';
  const climaxReaction = isSpace
    ? '¡EL TIEMPO SE DETIENE!'
    : isDisaster
      ? '¡IMPACTO GLOBAL!'
      : isOcean
        ? '¡NIVEL CRÍTICO!'
        : isNature
          ? '¡SIN VUELTA ATRÁS!'
          : '¡SISTEMA EN ROJO!';

  const spaceAction = (env, fallback) => (env === 'roblox-space' ? 'floating' : fallback);
  const camAltA = epIdx % 2 === 0 ? 'pan-right' : 'pan-left';
  const camAltB = epIdx % 2 === 0 ? 'low-angle' : 'wide';
  const camAltC = epIdx % 2 === 0 ? 'orbit-left' : 'orbit-right';

  // 11 pure high-retention scientific scenes (~110-124 words -> 38-43s, zero filler!)
  const scenes = [
    // 0:00 EXACT QUESTION HOOK
    {
      id: 's01', beat: 'gancho', mood: 'curious', sfx: 'tick',
      camera: 'closeup', env: w0, prop: spaceProp,
      text: ep.question,
      actors: [hero('shocked', spaceAction(w0, 'jumping'), [0, 0, 0], 0)],
      chatBubble: { speaker: 'Blox_01', text: introReaction, align: 'center', topPx: 350 },
      hud: makeHud(p0, 8),
    },
    // FASE 1
    {
      id: 's02', beat: 'fase1', mood: 'curious', sfx: 'whoosh',
      camera: camAltB, env: w0, prop: spaceProp,
      text: p0.lines[0],
      actors: [
        hero('normal', spaceAction(w0, 'walking'), [-1.2, 0, 0.3], 0.22),
        scientist('normal', spaceAction(w0, 'pointing'), [1.35, 0, -0.2], -0.28),
      ],
      chatBubble: { speaker: isSpace ? 'Astro_Blox' : 'Dr. Blox', text: metricCallout(p0), align: 'right', topPx: 355 },
      hud: makeHud(p0, 18),
    },
    {
      id: 's03', beat: 'fase1', mood: 'curious', sfx: 'tick',
      camera: camAltA, env: w0, prop: spaceProp,
      text: p0.lines[1],
      actors: [hero('normal', spaceAction(w0, 'running'), [0, 0, 0.2], 0)],
      chatBubble: { speaker: 'Blox_01', text: metricSecond(p0), align: 'center', topPx: 350 },
      hud: makeHud(p0, 28),
    },
    // FASE 2
    {
      id: 's04', beat: 'fase2', mood: 'tension', sfx: 'heartbeat',
      camera: 'wide', env: w1, prop: spaceProp,
      text: p1.lines[0],
      actors: [
        hero('scared', spaceAction(w1, 'running'), [-1.2, 0, 0.3], 0.2),
        classmate('shocked', spaceAction(w1, 'pointing'), [1.35, 0, -0.15], -0.3),
      ],
      chatBubble: { speaker: 'Jugador_02', text: midReaction, align: 'right', topPx: 355, danger: true },
      hud: makeHud(p1, 42),
    },
    {
      id: 's05', beat: 'fase2', mood: 'tension', sfx: 'alarm',
      camera: 'closeup', env: w1, prop: spaceProp,
      text: p1.lines[1],
      actors: [hero('shocked', spaceAction(w1, 'panicking'), [0, 0, 0.2], 0)],
      chatBubble: { speaker: 'Blox_01', text: metricCallout(p1), align: 'center', topPx: 350, danger: true },
      hud: makeHud(p1, 55),
    },
    // FASE 3
    {
      id: 's06', beat: 'fase3', mood: 'tension', sfx: 'heartbeat',
      camera: camAltC, env: w2, prop: spaceProp,
      text: p2.lines[0],
      actors: isSpace || isOcean
        ? [hero('scared', spaceAction(w2, 'panicking'), [0, 0, 0.4], 0)]
        : [
            hero('scared', 'running', [-1.2, 0, 0.5], 0.3),
            monster('evil', 'walking', [1.35, 0, -0.7], -0.22),
          ],
      chatBubble: { speaker: 'Blox_01', text: metricCallout(p2), align: 'left', topPx: 355, danger: true },
      hud: makeHud(p2, 70),
    },
    {
      id: 's07', beat: 'fase3', mood: 'twist', sfx: 'alarm',
      camera: 'camera-shake', env: w2, prop: spaceProp,
      text: p2.lines[1],
      actors: [
        hero('shocked', spaceAction(w2, 'panicking'), [-1.05, 0, 0.5], 0.15),
        scientist('shocked', spaceAction(w2, 'panicking'), [1.3, 0, -0.4], -0.28),
      ],
      chatBubble: { speaker: 'ALERTA', text: metricSecond(p2), align: 'center', topPx: 350, danger: true },
      hud: makeHud(p2, 82),
    },
    // FASE 4 (CLÍMAX + DATO PERTURBADOR + LOOP)
    {
      id: 's08', beat: 'fase4', mood: 'twist', sfx: 'boom',
      camera: 'low-angle', env: w3, prop: spaceProp,
      text: p3.lines[0],
      actors: [
        hero('scared', spaceAction(w3, 'panicking'), [-1.15, 0, 0.4], 0.2),
        classmate('shocked', spaceAction(w3, 'panicking'), [1.35, 0, -0.2], -0.3),
      ],
      chatBubble: { speaker: 'SISTEMA', text: climaxReaction, align: 'right', topPx: 355, danger: true },
      hud: makeHud(p3, 94),
    },
    {
      id: 's09', beat: 'fase4', mood: 'twist', sfx: 'alarm',
      camera: 'camera-shake', env: w3, prop: spaceProp,
      text: p3.lines[1],
      actors: [hero('shocked', spaceAction(w3, 'panicking'), [0, 0, 0.2], 0)],
      chatBubble: { speaker: 'ALERTA ROJA', text: metricCallout(p3), align: 'center', topPx: 350, danger: true },
      hud: makeHud(p3, 100),
    },
    {
      id: 's10', beat: 'cierre', mood: 'twist', sfx: 'gasp',
      camera: 'dramatic-zoom', env: w3, prop: spaceProp,
      text: `${ep.ctaQuestion} Comentá abajo.`,
      actors: [hero('shocked', spaceAction(w3, 'pointing'), [0, 0, 0.2], 0)],
      chatBubble: { speaker: 'Blox_01', text: ep.ctaQuestion, align: 'center', topPx: 345 },
      hud: makeHud(p3, 100),
    },
    {
      id: 's11', beat: 'cierre', mood: 'twist', sfx: 'tick',
      camera: 'wide', env: w0, prop: spaceProp,
      text: 'Porque ahora ya sabés exactamente...',
      actors: [hero('scared', spaceAction(w0, 'idle'), [0, 0, 0], 0)],
      chatBubble: { speaker: 'Blox_01', text: ep.milestones?.[0] || 'Inicio...', align: 'center', topPx: 355 },
      hud: makeHud(p3, 100),
    },
  ];

  const catTag = `#${ep.category.replace(/[^a-zA-Z0-9]/g, '')}`;
  return {
    channel: 'qps',
    visualTheme: 'roblox',
    worldRule: shortRule,
    slug: ep.slug,
    title: ep.question,
    series: '¿Qué Pasaría Si...?',
    episodeNumber: ep.id,
    niche: '¿Qué Pasaría Si...?',
    protagonist: 'roblox_hero',
    voice: { name: 'es-AR-TomasNeural', rate: '+14%', pitch: '-2Hz' },
    choice: null,
    simulation: {
      episodeId: ep.id,
      category: ep.category,
      milestones: ep.milestones,
    },
    publish: {
      youtubeTitle: ep.youtubeTitle.slice(0, 60),
      socialCaption: `${ep.question} ${ep.ctaQuestion} Comentá abajo qué simulación extrema querés ver mañana.`,
      autoComment: `👇 ${ep.ctaQuestion} Comentá abajo qué simulación querés ver mañana.`,
      hashtags: ['#Shorts', '#QuePasariaSi', '#Roblox', catTag, '#Ciencia'],
    },
    scenes,
  };
}

function getSeasonAndEpisode(roadmap, state, argv) {
  const seasonFlag = argv.find((a) => a.startsWith('--season='));
  const epFlag = argv.find((a) => a.startsWith('--ep='));

  const targetSeasonId = seasonFlag ? seasonFlag.slice('--season='.length).trim().toUpperCase() : state.seasonId;
  const targetEpNum = epFlag ? Number(epFlag.slice('--ep='.length)) : state.episodeNumber;

  const season = roadmap.seasons.find((s) => s.seasonId === targetSeasonId) || roadmap.seasons[0];
  const episode = season.episodes.find((e) => e.ep === targetEpNum) || season.episodes[0];
  return { season, episode };
}

function defaultActors(env, emotion = 'neutral', action = 'idle', extraRole = null) {
  const y = env === 'car-interior' ? 1295 : env === 'street-night' || env === 'gas-station' ? 1245 : 1230;
  const x = env === 'car-interior' ? 365 : extraRole ? 360 : 460;
  const list = [{ role: 'bruno', x, y, scale: env === 'car-interior' ? 1.05 : 1.0, emotion, action }];
  if (extraRole) {
    list.push({ role: extraRole, x: 750, y, scale: 0.98, emotion: 'paranoid', action: 'pointing', flip: true });
  }
  return list;
}

/**
 * Generates a tightly paced 16-to-18 micro-scene script (100-120 words -> 38-45s)
 * obeying the 0:00 immediate danger/rule hook rule and using >= 3 distinct 2.5D locations.
 */
function buildEpisodeStory(season, ep, previousChoice) {
  // Prefer hand-crafted zero-filler episodes when available for this season!
  if (season.seasonId === 'S01') {
    return buildS01Episode(ep.ep, previousChoice);
  }

  const locs = season.locations; // 4 season-specific locations
  const L0 = locs[0]; // Primary setting (e.g. office, subway-station, supermarket, apartment-hallway, car-interior)
  const L1 = locs[1]; // Secondary setting
  const L2 = locs[2]; // Third setting
  const L3 = locs[3] || locs[1];

  const isFinale = Boolean(ep.isSeasonFinale);
  const slug = `${season.seasonId.toLowerCase()}-ep${String(ep.ep).padStart(2, '0')}-${season.slug}`;
  const isEp1 = ep.ep === 1;
  const choiceLetter = previousChoice === 'B' ? 'B' : 'A';
  const contextLine = isEp1 ? ep.context : (choiceLetter === 'B' ? ep.branchB : ep.branchA);

  let scenes = [];

  if (season.seasonId === 'S01' && ep.ep === 1) {
    // 16 tight micro-scenes (~111 words -> 38-44s with ElevenLabs speed 1.12 + 6s freeze!)
    scenes = [
      {
        id: 's01', beat: 'gancho', mood: 'tension', sfx: 'phone',
        camera: 'closeup', env: 'office', prop: 'red_phone_ring',
        text: 'Si suena el teléfono rojo, jamás hables.',
        actors: [{ role: 'bruno', x: 430, y: 1230, scale: 1.02, emotion: 'shocked', action: 'idle' }],
        hud: { clock: '02:03', clockAlert: true },
      },
      {
        id: 's02', beat: 'gancho', mood: 'curious', sfx: 'tick',
        camera: 'wide', env: 'car-interior',
        text: 'Bruno llegó de noche a cuidar un edificio.',
        actors: [{ role: 'bruno', x: 365, y: 1295, scale: 1.05, emotion: 'neutral', action: 'idle' }],
        hud: { clock: '23:54' },
      },
      {
        id: 's03', beat: 'reglas', mood: 'curious', sfx: 'whoosh',
        camera: 'pan-right', env: 'street-night',
        text: 'Pagaban fortuna, pero el encargado temblaba.',
        actors: [
          { role: 'bruno', x: 380, y: 1245, scale: 0.98, emotion: 'confused', action: 'walking' },
          { role: 'manager', x: 760, y: 1245, scale: 0.98, emotion: 'paranoid', action: 'holding_rules', flip: true },
        ],
        hud: { clock: '23:58' },
      },
      {
        id: 's04', beat: 'reglas', mood: 'curious', sfx: 'tick',
        camera: 'wide', env: 'apartment-hallway',
        text: 'Le dejó tres reglas en el pasillo.',
        actors: [
          { role: 'bruno', x: 360, y: 1240, scale: 0.98, emotion: 'confused', action: 'holding_rules' },
          { role: 'manager', x: 740, y: 1240, scale: 0.98, emotion: 'shocked', action: 'pointing', flip: true },
        ],
        hud: { clock: '00:02' },
      },
      {
        id: 's05', beat: 'reglas', mood: 'tension', sfx: 'tick',
        camera: 'closeup', env: 'office', prop: 'clock_0015',
        text: 'Uno: no mires monitores tras las dos.',
        actors: [{ role: 'bruno', x: 400, y: 1230, scale: 1.0, emotion: 'neutral', action: 'holding_rules' }],
        hud: { clock: '00:15', ruleNumber: 1, ruleText: 'No mires monitores tras las 2:00' },
      },
      {
        id: 's06', beat: 'reglas', mood: 'tension', sfx: 'gasp',
        camera: 'wide', env: 'office', prop: 'clock_0015',
        text: 'Dos: el teléfono rojo se atiende mudo.',
        actors: [{ role: 'bruno', x: 410, y: 1230, scale: 1.0, emotion: 'confused', action: 'pointing' }],
        hud: { clock: '00:16', ruleNumber: 2, ruleText: 'Teléfono rojo: atendé en silencio' },
      },
      {
        id: 's07', beat: 'reglas', mood: 'tension', sfx: 'knock',
        camera: 'low-angle', env: 'office', prop: 'clock_0015',
        text: 'Tres: pase lo que pase, no abras.',
        actors: [{ role: 'bruno', x: 370, y: 1230, scale: 1.0, emotion: 'shocked', action: 'blocking' }],
        hud: { clock: '00:17', ruleNumber: 3, ruleText: 'Jamás abras la puerta' },
      },
      {
        id: 's08', beat: 'escalada', mood: 'curious', sfx: 'tick',
        camera: 'closeup', env: 'office', prop: 'clock_0100',
        text: 'A la una, Bruno se rió tomando café.',
        actors: [{ role: 'bruno', x: 410, y: 1230, scale: 1.0, emotion: 'smirk', action: 'coffee' }],
        hud: { clock: '01:00' },
      },
      {
        id: 's09', beat: 'escalada', mood: 'tension', sfx: 'heartbeat',
        camera: 'wide', env: 'office', prop: 'lights_flicker',
        text: 'A las dos, las luces fallaron.',
        actors: [{ role: 'bruno', x: 370, y: 1230, scale: 0.98, emotion: 'confused', action: 'idle' }],
        hud: { clock: '02:00', clockAlert: true },
      },
      {
        id: 's10', beat: 'escalada', mood: 'tension', sfx: 'knock',
        camera: 'pan-left', env: 'apartment-hallway', prop: 'shadow_corridor',
        text: 'En el pasillo oscuro se oyeron pasos.',
        actors: [{ role: 'shadow', x: 540, y: 1180, scale: 0.78, emotion: 'neutral', action: 'walking' }],
        hud: { clock: '02:01', clockAlert: true },
      },
      {
        id: 's11', beat: 'escalada', mood: 'tension', sfx: 'gasp',
        camera: 'closeup', env: 'office', prop: 'cctv_figure',
        text: 'En cámara había una sombra afuera.',
        actors: [{ role: 'bruno', x: 390, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
        hud: { clock: '02:02', clockAlert: true },
      },
      {
        id: 's12', beat: 'climax', mood: 'twist', sfx: 'phone',
        camera: 'camera-shake', env: 'office', prop: 'red_phone_ring',
        text: 'Dos y tres: sonó el teléfono rojo.',
        actors: [{ role: 'bruno', x: 390, y: 1230, scale: 1.0, emotion: 'paranoid', action: 'pointing' }],
        hud: { clock: '02:03', clockAlert: true },
      },
      {
        id: 's13', beat: 'climax', mood: 'twist', sfx: 'knock',
        camera: 'wide', env: 'office', prop: 'red_phone_and_knock',
        text: 'Y golpearon su puerta con furia.',
        actors: [{ role: 'bruno', x: 430, y: 1230, scale: 0.98, emotion: 'shocked', action: 'panicking' }],
        hud: { clock: '02:03', clockAlert: true },
      },
      {
        id: 's14', beat: 'climax', mood: 'twist', sfx: 'heartbeat',
        camera: 'closeup', env: 'office', prop: 'red_phone_and_knock',
        text: 'Si atiende, lo oyen; si no, pierde.',
        actors: [{ role: 'bruno', x: 440, y: 1230, scale: 1.02, emotion: 'paranoid', action: 'hiding' }],
        hud: { clock: '02:03', clockAlert: true },
      },
      {
        id: 's15', beat: 'decision', mood: 'twist', sfx: 'phone',
        camera: 'closeup', env: 'office', prop: 'red_phone_and_knock',
        text: '¿Qué hace Bruno? Comentá A: atender mudo.',
        actors: [{ role: 'bruno', x: 450, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
        hud: { clock: '02:03', clockAlert: true },
      },
      {
        id: 's16', beat: 'decision', mood: 'twist', sfx: 'tick',
        camera: 'closeup', env: 'office', prop: 'red_phone_and_knock',
        text: 'O B: esconderse. Mañana animamos la ganadora.',
        actors: [{ role: 'bruno', x: 450, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
        hud: { clock: '02:03', clockAlert: true },
      },
    ];
  } else {
    // Generalized 16-scene tightly-paced builder (strictly 100-120 words -> 38-45s!)
    const ruleList = ep.rules || [];
    const r0 = ruleList[0];
    const r1 = ruleList[1];
    const r2 = ruleList[2];

    // Helper to keep long roadmap strings crisp and within ~9-11 words per scene
    const clip = (str, maxW = 10) => {
      const words = String(str || '').trim().split(/\s+/).filter(Boolean);
      if (words.length <= maxW) return words.join(' ');
      const cut = words.slice(0, maxW).join(' ').replace(/[,;:]$/, '');
      return /[.!?]$/.test(cut) ? cut : `${cut}.`;
    };
    const finaleParts = isFinale ? String(ep.finaleTwist || '').split(/\.\s+/).filter(Boolean) : [];

    scenes = [
      // 0:00 MANDATORY DANGER/RULE HOOK
      {
        id: 's01', beat: 'gancho', mood: 'tension', sfx: 'gasp',
        camera: 'closeup', env: L0,
        text: clip(ep.hookRule, 10),
        actors: defaultActors(L0, 'shocked', 'idle'),
        hud: { clock: ep.clockPeak, clockAlert: true },
      },
      // Scene 2: Context / Branch consequence from previous episode's winning vote
      {
        id: 's02', beat: 'gancho', mood: 'curious', sfx: 'whoosh',
        camera: 'wide', env: L1,
        text: clip(contextLine, 11),
        actors: defaultActors(L1, 'confused', 'walking'),
        hud: { clock: ep.clockStart },
      },
      {
        id: 's03', beat: 'reglas', mood: 'curious', sfx: 'tick',
        camera: 'pan-right', env: L2,
        text: isEp1 ? 'Encontró una nota con tres reglas.' : `Ganó la opción ${choiceLetter} y todo empeoró.`,
        actors: defaultActors(L2, 'confused', 'holding_rules'),
        hud: { clock: ep.clockStart },
      },
      {
        id: 's04', beat: 'reglas', mood: 'tension', sfx: 'tick',
        camera: 'closeup', env: L0,
        text: r0 ? clip(`Uno: ${r0.text.toLowerCase()}.`, 8) : 'El reloj avanzaba demasiado lento.',
        actors: defaultActors(L0, 'neutral', 'holding_rules'),
        hud: r0 ? { clock: ep.clockStart, ruleNumber: 1, ruleText: r0.text } : { clock: ep.clockStart },
      },
      {
        id: 's05', beat: 'reglas', mood: 'tension', sfx: 'knock',
        camera: 'wide', env: L0,
        text: r1 ? clip(`Dos: ${r1.text.toLowerCase()}.`, 8) : 'Bruno alumbró el lugar temblando.',
        actors: defaultActors(L0, 'confused', 'flashlight'),
        hud: r1 ? { clock: ep.clockStart, ruleNumber: 2, ruleText: r1.text } : { clock: ep.clockStart },
      },
      {
        id: 's06', beat: 'reglas', mood: 'tension', sfx: 'gasp',
        camera: 'low-angle', env: L3,
        text: r2 ? clip(`Tres: ${r2.text.toLowerCase()}.`, 8) : 'Una sombra cruzó por atrás.',
        actors: defaultActors(L3, 'paranoid', 'blocking'),
        hud: r2 ? { clock: ep.clockStart, ruleNumber: 3, ruleText: r2.text } : { clock: ep.clockStart },
      },
      {
        id: 's07', beat: 'escalada', mood: 'curious', sfx: 'tick',
        camera: 'pan-left', env: L1,
        text: 'Hubo un silencio helado.',
        actors: defaultActors(L1, 'smirk', 'idle'),
        hud: { clock: ep.clockStart },
      },
      {
        id: 's08', beat: 'escalada', mood: 'tension', sfx: 'heartbeat',
        camera: 'closeup', env: L0,
        text: 'De golpe, las luces parpadearon.',
        actors: defaultActors(L0, 'confused', 'idle'),
        hud: { clock: ep.clockPeak, clockAlert: true },
      },
      {
        id: 's09', beat: 'escalada', mood: 'tension', sfx: 'knock',
        camera: 'wide', env: L2,
        text: 'Un golpe seco sonó detrás.',
        actors: [{ role: 'shadow', x: 540, y: 1210, scale: 0.85, emotion: 'neutral', action: 'walking' }],
        hud: { clock: ep.clockPeak, clockAlert: true },
      },
      {
        id: 's10', beat: 'escalada', mood: 'tension', sfx: 'gasp',
        camera: 'closeup', env: L0,
        text: clip(ep.midDanger, 10),
        actors: defaultActors(L0, 'shocked', 'panicking'),
        hud: { clock: ep.clockPeak, clockAlert: true },
      },
      {
        id: 's11', beat: 'climax', mood: 'twist', sfx: 'heartbeat',
        camera: 'camera-shake', env: L0,
        text: 'Bruno quedó sin escapatoria.',
        actors: defaultActors(L0, 'paranoid', 'hiding'),
        hud: { clock: ep.clockPeak, clockAlert: true },
      },
      {
        id: 's12', beat: 'climax', mood: 'twist', sfx: 'knock',
        camera: 'wide', env: L3,
        text: isFinale ? 'Las reglas eran una trampa.' : clip(ep.cliffhanger, 10),
        actors: defaultActors(L3, 'shocked', 'panicking'),
        hud: { clock: ep.clockPeak, clockAlert: true },
      },
      {
        id: 's13', beat: 'climax', mood: 'twist', sfx: 'gasp',
        camera: 'closeup', env: L0,
        text: isFinale ? clip(`${finaleParts[0] || ep.finaleTwist}.`, 11) : 'Solo tiene segundos para actuar.',
        actors: defaultActors(L0, 'shocked', 'panicking'),
        hud: { clock: ep.clockPeak, clockAlert: true },
      },
      {
        id: 's14', beat: isFinale ? 'giro' : 'climax', mood: 'twist', sfx: isFinale ? 'boom' : 'heartbeat',
        camera: 'camera-shake', env: L0,
        text: isFinale ? clip(`${finaleParts[1] || 'La pesadilla recién empieza'}.`, 9) : 'El peligro está encima.',
        actors: defaultActors(L0, 'shocked', 'panicking'),
        hud: { clock: ep.clockPeak, clockAlert: true },
      },
      {
        id: 's15', beat: isFinale ? 'giro' : 'decision', mood: 'twist', sfx: 'heartbeat',
        camera: 'closeup', env: L0,
        text: isFinale
          ? `Fin de ${season.title}. ¿Qué nota le ponés?`
          : clip(`¿Qué hace Bruno? A: ${ep.choice.optionA.toLowerCase()}.`, 9),
        actors: defaultActors(L0, 'shocked', 'panicking'),
        hud: { clock: ep.clockPeak, clockAlert: true },
      },
      {
        id: 's16', beat: isFinale ? 'giro' : 'decision', mood: 'twist', sfx: isFinale ? 'boom' : 'tick',
        camera: 'closeup', env: L1,
        text: isFinale
          ? 'Mañana arranca la nueva temporada.'
          : clip(`O B: ${ep.choice.optionB.toLowerCase()}. Votá ya.`, 9),
        actors: defaultActors(L1, 'shocked', 'panicking'),
        hud: { clock: ep.clockPeak, clockAlert: true },
      },
    ];
  }

  const choiceObj = isFinale
    ? null
    : {
        durationSec: 3.2,
        question: ep.choice.question || '¿QUÉ HACE BRUNO?',
        optionA: ep.choice.optionA,
        optionB: ep.choice.optionB,
        riskyOption: ep.choice.riskyOption || 'A',
        cta: 'COMENTÁ A O B · MAÑANA 19:00 ANIMAMOS LA GANADORA',
      };

  const seasonTag = `#${season.title.replace(/[^a-zA-Z0-9áéíóúñÁÉÍÓÚÑ]/g, '')}`;
  const youtubeTitle = (isFinale ? ep.titleHook : ep.choice.titleHook) || `¿Qué hace Bruno? Ep.${ep.ep} · A o B #Shorts`;
  const socialCaption = isFinale
    ? `FINAL de ${season.title} (${season.seasonId} Ep. 6). ¿Te esperabas ese giro? Dejá tu nota del 1 al 10 en los comentarios. Mañana a las 19:00 arranca la nueva temporada.`
    : `${season.seasonId} Ep. ${ep.ep} de ${season.title}. ¿Qué hace Bruno ahora? Comentá A (${ep.choice.optionA}) o B (${ep.choice.optionB}). Mañana a las 19:00 animo la opción más votada.`;

  return {
    slug,
    title: `${season.title} — Episodio ${ep.ep}: ${ep.title}`,
    series: 'Bruno vs. Reglas de Supervivencia',
    seasonId: season.seasonId,
    seasonSlug: season.slug,
    seasonTitle: season.title,
    episodeNumber: ep.ep,
    isSeasonFinale: isFinale,
    previousChoice: previousChoice || null,
    niche: 'Bruno vs. Reglas de Supervivencia',
    protagonist: 'bruno',
    voice: { name: 'es-AR-TomasNeural', rate: '+10%', pitch: '-2Hz' },
    choice: choiceObj,
    publish: {
      youtubeTitle: youtubeTitle.slice(0, 60),
      socialCaption,
      hashtags: ['#Shorts', '#ReglasDeSupervivencia', '#HistoriaInteractiva', seasonTag, '#Animacion2D'],
    },
    scenes,
  };
}

export function writeCurrentEpisode(argv = process.argv.slice(2)) {
  const channel = parseChannelArg(argv);

  if (channel === 'sabiasque') {
    const sqRoadmap = JSON.parse(fs.readFileSync(SQ_ROADMAP_PATH, 'utf8'));
    const sqState = loadSabiasQueState();
    const epFlag = argv.find((a) => a.startsWith('--ep='));
    const targetIdx = epFlag
      ? Math.max(0, (Number(epFlag.slice('--ep='.length)) - 1) % sqRoadmap.episodes.length)
      : (sqState.currentEpisodeIndex || 0) % sqRoadmap.episodes.length;
    const ep = sqRoadmap.episodes[targetIdx];
    const story = buildSabiasQueStory(ep);
    story.scenes = assignDroneCameraPresets(story.scenes);
    const header = [
      `// Generado automáticamente por scripts/write-episode.mjs --channel=sabiasque`,
      `// Canal: ¿Sabías Que...? | Episodio ${ep.id}/${sqRoadmap.episodes.length} (${ep.giantType})`,
      ``,
      `export const STORY = ${JSON.stringify(story, null, 2)};`,
      ``,
    ].join('\n');
    fs.writeFileSync(OUT_STORY_PATH, header, 'utf8');
    const words = story.scenes.reduce((a, s) => a + s.text.trim().split(/\s+/).length, 0);
    console.log(`[WRITE-EPISODE:SABIASQUE] Escrito Ep.${ep.id}/30 ("${story.title}") -> src/story/current-story.mjs`);
    console.log(`  Escenas: ${story.scenes.length} | Palabras: ${words} | Objeto 3D: ${ep.giantType} | Badges: ${(ep.techBadges || []).length}`);
    return story;
  }

  if (channel === 'qps') {
    const qpsRoadmap = JSON.parse(fs.readFileSync(QPS_ROADMAP_PATH, 'utf8'));
    const qpsState = loadQpsState();
    const epFlag = argv.find((a) => a.startsWith('--ep='));
    const targetIdx = epFlag
      ? Math.max(0, (Number(epFlag.slice('--ep='.length)) - 1) % qpsRoadmap.episodes.length)
      : (qpsState.currentEpisodeIndex || 0) % qpsRoadmap.episodes.length;
    const ep = qpsRoadmap.episodes[targetIdx];
    const story = buildQpsStory(ep);
    story.scenes = assignDroneCameraPresets(story.scenes);
    const header = [
      `// Generado automáticamente por scripts/write-episode.mjs --channel=qps`,
      `// Canal: ¿Qué Pasaría Si...? | Episodio ${ep.id}/${qpsRoadmap.episodes.length} (${ep.category})`,
      ``,
      `export const STORY = ${JSON.stringify(story, null, 2)};`,
      ``,
    ].join('\n');
    fs.writeFileSync(OUT_STORY_PATH, header, 'utf8');
    const words = story.scenes.reduce((a, s) => a + s.text.trim().split(/\s+/).length, 0);
    const locs = [...new Set(story.scenes.map((s) => s.env))];
    console.log(`[WRITE-EPISODE:QPS] Escrito Ep.${ep.id}/30 ("${ep.question}") -> src/story/current-story.mjs`);
    console.log(`  Escenas: ${story.scenes.length} | Palabras: ${words} | Locaciones (${locs.length}): ${locs.join(', ')}`);
    return story;
  }

  const roadmap = JSON.parse(fs.readFileSync(ROADMAP_PATH, 'utf8'));
  const state = loadCampaignState();
  const cliChoice = parseChoiceArg(argv);
  const { season, episode } = getSeasonAndEpisode(roadmap, state, argv);
  const effectiveChoice = cliChoice || state.winningChoice || state.previousChoice;

  const story = { channel: 'bruno', visualTheme: 'bruno-toon-3d', ...buildEpisodeStory(season, episode, effectiveChoice) };
  story.scenes = enforceBrunoVisualCoherence(assignDroneCameraPresets(story.scenes));
  const header = [
    `// Generado automáticamente por scripts/write-episode.mjs`,
    `// Serie: ${story.series} | ${story.seasonId} "${story.seasonTitle}" | Episodio ${story.episodeNumber}/6`,
    `// Decisión previa aplicada: ${story.previousChoice || 'ninguna (inicio de temporada)'}`,
    ``,
    `export const STORY = ${JSON.stringify(story, null, 2)};`,
    ``,
  ].join('\n');

  fs.writeFileSync(OUT_STORY_PATH, header, 'utf8');
  const words = story.scenes.reduce((a, s) => a + s.text.trim().split(/\s+/).length, 0);
  const locs = [...new Set(story.scenes.map((s) => s.env))];
  console.log(
    `[WRITE-EPISODE] Escrito ${story.seasonId} Ep.${story.episodeNumber} ("${story.title}") -> src/story/current-story.mjs`
  );
  console.log(
    `  Escenas: ${story.scenes.length} | Palabras: ${words} | Locaciones (${locs.length}): ${locs.join(', ')} | Finale: ${story.isSeasonFinale}`
  );
  return story;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  writeCurrentEpisode();
}
