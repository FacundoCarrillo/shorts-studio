import fs from 'node:fs';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const STATE_PATH = path.join(ROOT, 'data', 'campaign-state.json');

export function loadCampaignState() {
  if (!fs.existsSync(STATE_PATH)) {
    return {
      seriesTitle: 'Bruno vs. Reglas de Supervivencia',
      seasonId: 'S01',
      seasonTitle: 'El Turno Nocturno',
      episodeNumber: 1,
      previousChoice: null,
      history: [],
      updatedAt: new Date().toISOString(),
    };
  }
  return JSON.parse(fs.readFileSync(STATE_PATH, 'utf8'));
}

export function saveCampaignState(state) {
  fs.mkdirSync(path.dirname(STATE_PATH), { recursive: true });
  const next = { ...state, updatedAt: new Date().toISOString() };
  fs.writeFileSync(STATE_PATH, JSON.stringify(next, null, 2));
  return next;
}

export function parseChoiceArg(argv = process.argv.slice(2)) {
  const flag = argv.find((a) => a.startsWith('--choice='));
  if (!flag) return null;
  const val = flag.slice('--choice='.length).trim().toUpperCase();
  if (val !== 'A' && val !== 'B') {
    throw new Error(`Opción inválida en ${flag}. Usá --choice=A o --choice=B.`);
  }
  return val;
}

/**
 * Applies `--choice=A` or `--choice=B` from CLI to prepare campaign memory for the next episode.
 */
export function applyChoiceToCampaign(choice, story = null) {
  const state = loadCampaignState();
  if (!choice) return state;

  const alreadyRecorded =
    state.previousChoice === choice &&
    Array.isArray(state.history) &&
    state.history.some((h) => h.episodeNumber === state.episodeNumber - 1 && h.winningChoice === choice);

  if (alreadyRecorded) return state;

  const history = Array.isArray(state.history) ? [...state.history] : [];
  history.push({
    seasonId: state.seasonId,
    episodeNumber: state.episodeNumber,
    storySlug: story ? story.slug : null,
    winningChoice: choice,
    recordedAt: new Date().toISOString(),
  });

  const next = saveCampaignState({
    ...state,
    episodeNumber: state.episodeNumber + 1,
    previousChoice: choice,
    history,
  });
  console.log(`[CAMPAIGN] Opción ganadora registrada: ${choice} -> Preparado para ${next.seasonId} Ep.${next.episodeNumber}`);
  return next;
}
