import { pathToFileURL } from 'node:url';

// Reglas fijas del canal "Dilemas con plata y contratos imposibles".
export const RULES = {
  sceneCount: 22,
  minWords: 135,
  maxWords: 150,
  maxWordsPerScene: 12,
  protagonist: 'bruno',
  beats: [
    { beat: 'gancho', from: 1, to: 2 },
    { beat: 'facil', from: 3, to: 7 },
    { beat: 'escalada', from: 8, to: 15 },
    { beat: 'climax', from: 16, to: 20 },
    { beat: 'giro', from: 21, to: 22 },
  ],
  moneyProps: [
    'cash_stacks', 'cash_rain', 'cash_fly_away',
    'contract', 'contract_fridge', 'contract_void',
    'phone_locked', 'phone_alerts', 'phone_deposit', 'phone_unlocked',
    'wall_clock',
  ],
};

export function countWords(text) {
  return String(text || '').trim().split(/\s+/).filter(Boolean).length;
}

const cueName = (c) => (typeof c === 'string' ? c : c && c.name);

export function validateStory(story) {
  const errors = [];
  const warnings = [];
  const scenes = story.scenes || [];

  if (scenes.length !== RULES.sceneCount) {
    errors.push(`Debe tener ${RULES.sceneCount} micro-escenas (tiene ${scenes.length}).`);
  }

  const totalWords = scenes.reduce((acc, s) => acc + countWords(s.text), 0);
  if (totalWords < RULES.minWords || totalWords > RULES.maxWords) {
    errors.push(`El guion debe tener ${RULES.minWords}-${RULES.maxWords} palabras (tiene ${totalWords}).`);
  }

  scenes.forEach((s, i) => {
    const n = i + 1;
    const expected = (RULES.beats.find((b) => n >= b.from && n <= b.to) || {}).beat;
    if (s.beat !== expected) {
      errors.push(`Escena ${n} (${s.id}) debe tener beat '${expected}' (tiene '${s.beat}').`);
    }
    const w = countWords(s.text);
    if (w > RULES.maxWordsPerScene) {
      warnings.push(`Escena ${n} (${s.id}) tiene ${w} palabras: puede superar los 2.5 s por corte.`);
    }
    (s.actors || []).forEach((a) => {
      if (a.role === 'dad') errors.push(`Escena ${n}: usar role 'bruno' (no 'dad').`);
    });
  });

  if (!story.deal || !story.deal.amountUsd || !story.deal.rule) {
    errors.push("Falta el objeto 'deal' con amountUsd y rule.");
  }

  const hookText = scenes.slice(0, 2).map((s) => s.text).join(' ');
  if (!/d[oó]lar/i.test(hookText)) {
    errors.push('El gancho (escenas 1-2) debe mencionar la cifra en dólares.');
  }
  const hookProps = scenes.slice(0, 2).flatMap((s) => s.props || []);
  if (!hookProps.some((p) => RULES.moneyProps.includes(p))) {
    errors.push('El gancho debe mostrar al menos un prop de dinero, contrato o celular.');
  }

  const brunoScenes = scenes.filter((s) => (s.actors || []).some((a) => a.role === RULES.protagonist)).length;
  if (brunoScenes < Math.ceil(scenes.length * 0.6)) {
    errors.push(`Bruno debe aparecer en al menos el 60% de las escenas (aparece en ${brunoScenes}).`);
  }

  const last = scenes[scenes.length - 1];
  if (last && !(last.sfx || []).some((c) => cueName(c) === 'impact')) {
    errors.push("La última escena del giro debe incluir el sfx 'impact'.");
  }
  const moneyCues = scenes.flatMap((s) => s.sfx || []).filter((c) => ['cash', 'coins'].includes(cueName(c))).length;
  if (moneyCues === 0) {
    errors.push("Incluí al menos un sfx 'cash' o 'coins' en los momentos de dinero.");
  }

  return { ok: errors.length === 0, errors, warnings, stats: { scenes: scenes.length, totalWords, brunoScenes } };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { STORY } = await import('../src/story/current-story.mjs');
  const r = validateStory(STORY);
  console.log(`Guion: "${STORY.title}" | escenas: ${r.stats.scenes} | palabras: ${r.stats.totalWords} | escenas con Bruno: ${r.stats.brunoScenes}`);
  r.warnings.forEach((w) => console.warn(`  [!] ${w}`));
  r.errors.forEach((e) => console.error(`  [X] ${e}`));
  if (!r.ok) process.exit(1);
  console.log('  [OK] Guion válido para el canal.');
}
