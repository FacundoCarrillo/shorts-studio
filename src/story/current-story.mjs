// Canal: "Dilemas con plata y contratos imposibles" — Protagonista fijo: Bruno.
// Estructura obligatoria: 22 micro-escenas, 135-150 palabras.
//   1-2 gancho | 3-7 facil | 8-15 escalada | 16-20 climax | 21-22 giro
// Validar con: node scripts/validate-story.mjs

export const STORY = {
  slug: 'cien-mil-sin-celular',
  title: 'Cien mil dólares por no desbloquear el celular',
  niche: 'Dilemas con plata y contratos imposibles',
  protagonist: 'bruno',
  deal: {
    amountUsd: 100000,
    amountLabel: 'US$ 100.000',
    days: 30,
    rule: 'No desbloquear el celular durante 30 días',
    penalty: 'Si lo desbloquea una sola vez, pierde todo',
  },
  voice: { name: 'es-AR-TomasNeural', rate: '+18%', pitch: '-2Hz' },
  scenes: [
    // ==================== 1-2 GANCHO ====================
    {
      id: 's01', beat: 'gancho', camera: 'crash-zoom-in', env: 'living_room',
      text: 'A Bruno le ofrecieron cien mil dólares.',
      actors: [
        { role: 'bruno', x: 380, y: 1215, scale: 1.0, emotion: 'shocked', action: 'idle' },
        { role: 'banker', x: 800, y: 1215, scale: 0.96, emotion: 'smirk', action: 'pointing', flip: true },
      ],
      props: ['cash_stacks', 'cash_rain'], hud: {}, sfx: ['cash'],
    },
    {
      id: 's02', beat: 'gancho', camera: 'low-angle', env: 'ministry_office',
      text: 'Treinta días sin desbloquear el celular, o lo perdía todo.',
      actors: [
        { role: 'banker', x: 540, y: 1220, scale: 1.02, emotion: 'smirk', action: 'pointing' },
      ],
      props: ['contract', 'phone_locked'], hud: {}, sfx: [],
    },

    // ==================== 3-7 FASE FÁCIL ====================
    {
      id: 's03', beat: 'facil', camera: 'crash-zoom-in', env: 'ministry_office',
      text: 'Firmó sin leer la letra chica.',
      actors: [
        { role: 'bruno', x: 620, y: 1220, scale: 1.02, emotion: 'smirk', action: 'signing' },
      ],
      props: ['contract'], hud: {}, sfx: [],
    },
    {
      id: 's04', beat: 'facil', camera: 'pan-right', env: 'living_room',
      text: 'Pensó que era la plata más fácil.',
      actors: [
        { role: 'bruno', x: 540, y: 1215, scale: 1.02, emotion: 'happy', action: 'celebrating' },
      ],
      props: ['cash_stacks'], hud: {}, sfx: ['coins'],
    },
    {
      id: 's05', beat: 'facil', camera: 'pan-left', env: 'bedroom',
      text: 'Guardó el celular en un cajón y festejó.',
      actors: [
        { role: 'bruno', x: 640, y: 1215, scale: 1.0, emotion: 'happy', action: 'celebrating' },
      ],
      props: ['drawer_phone'], hud: { day: 1 }, sfx: [],
    },
    {
      id: 's06', beat: 'facil', camera: 'low-angle', env: 'living_room',
      text: 'Día tres. Ni lo extrañaba.',
      actors: [
        { role: 'bruno', x: 540, y: 1215, scale: 1.0, emotion: 'smirk', action: 'coffee' },
      ],
      props: ['wall_clock'], hud: { day: 3 }, sfx: [],
    },
    {
      id: 's07', beat: 'facil', camera: 'crash-zoom-in', env: 'living_room',
      text: 'Se imaginaba nadando en billetes.',
      actors: [
        { role: 'bruno', x: 540, y: 1215, scale: 1.02, emotion: 'happy', action: 'celebrating' },
      ],
      props: ['cash_rain', 'cash_stacks'], hud: { day: 3 }, sfx: ['cash'],
    },

    // ==================== 8-15 ESCALADA PSICOLÓGICA ====================
    {
      id: 's08', beat: 'escalada', camera: 'camera-shake', env: 'bedroom',
      text: 'Día siete. El cajón vibraba sin parar.',
      actors: [
        { role: 'bruno', x: 640, y: 1215, scale: 1.0, emotion: 'confused', action: 'idle' },
      ],
      props: ['drawer_buzzing'], hud: { day: 7 }, sfx: [],
    },
    {
      id: 's09', beat: 'escalada', camera: 'crash-zoom-in', env: 'bedroom',
      text: 'Le llegaban alertas del banco sin abrir.',
      actors: [
        { role: 'bruno', x: 380, y: 1215, scale: 1.0, emotion: 'shocked', action: 'panicking' },
      ],
      props: ['phone_alerts'], hud: { day: 7 }, sfx: ['coins'],
    },
    {
      id: 's10', beat: 'escalada', camera: 'pan-right', env: 'bedroom',
      text: 'Día doce. Ojeras enormes, cero sueño.',
      actors: [
        { role: 'bruno', x: 640, y: 1215, scale: 1.0, emotion: 'exhausted', action: 'idle' },
      ],
      props: ['wall_clock', 'drawer_buzzing'], hud: { day: 12 }, sfx: [],
    },
    {
      id: 's11', beat: 'escalada', camera: 'low-angle', env: 'ministry_office',
      text: 'Su jefe lo echó por no contestar.',
      actors: [
        { role: 'bruno', x: 330, y: 1220, scale: 0.98, emotion: 'exhausted', action: 'idle' },
        { role: 'boss', x: 720, y: 1220, scale: 1.0, emotion: 'angry', action: 'pointing', flip: true },
      ],
      props: [], hud: { day: 12 }, sfx: [],
    },
    {
      id: 's12', beat: 'escalada', camera: 'camera-shake', env: 'house_front_street',
      text: 'Un vecino lo denunció por espía.',
      actors: [
        { role: 'bruno', x: 340, y: 1240, scale: 0.98, emotion: 'paranoid', action: 'panicking' },
        { role: 'police', x: 740, y: 1240, scale: 0.98, emotion: 'angry', action: 'pointing', flip: true },
      ],
      props: [], hud: { day: 14 }, sfx: [],
    },
    {
      id: 's13', beat: 'escalada', camera: 'crash-zoom-in', env: 'bedroom',
      text: 'Tapó el cajón con cinta.',
      actors: [
        { role: 'bruno', x: 640, y: 1215, scale: 1.0, emotion: 'paranoid', action: 'idle' },
      ],
      props: ['drawer_taped'], hud: { day: 16 }, sfx: [],
    },
    {
      id: 's14', beat: 'escalada', camera: 'pan-left', env: 'bedroom',
      text: 'Día veinte. Oía vibraciones hasta durmiendo.',
      actors: [
        { role: 'bruno', x: 640, y: 1215, scale: 1.0, emotion: 'paranoid', action: 'idle' },
      ],
      props: ['drawer_taped', 'wall_clock'], hud: { day: 20 }, sfx: [],
    },
    {
      id: 's15', beat: 'escalada', camera: 'crash-zoom-in', env: 'kitchen_hall',
      text: 'Le hablaba al contrato de la heladera.',
      actors: [
        { role: 'bruno', x: 580, y: 1230, scale: 1.0, emotion: 'paranoid', action: 'pointing', flip: true },
      ],
      props: ['contract_fridge'], hud: { day: 22 }, sfx: [],
    },

    // ==================== 16-20 CLÍMAX ====================
    {
      id: 's16', beat: 'climax', camera: 'camera-shake', env: 'living_room',
      text: 'Día veintinueve. Un ladrón le robó el celular.',
      actors: [
        { role: 'bruno', x: 330, y: 1215, scale: 1.0, emotion: 'shocked', action: 'panicking' },
        { role: 'thief', x: 740, y: 1215, scale: 0.98, emotion: 'smirk', action: 'stealing' },
      ],
      props: [], hud: { day: 29 }, sfx: [],
    },
    {
      id: 's17', beat: 'climax', camera: 'pan-right', env: 'house_front_street',
      text: 'Lo persiguió en pantuflas por la cuadra.',
      actors: [
        { role: 'bruno', x: 360, y: 1240, scale: 1.0, emotion: 'angry', action: 'walking' },
        { role: 'thief', x: 800, y: 1240, scale: 0.98, emotion: 'shocked', action: 'stealing' },
      ],
      props: [], hud: { day: 29 }, sfx: [],
    },
    {
      id: 's18', beat: 'climax', camera: 'low-angle', env: 'house_front_street',
      text: 'Lo recuperó antes de que lo prendiera.',
      actors: [
        { role: 'bruno', x: 470, y: 1240, scale: 1.02, emotion: 'smirk', action: 'phone' },
        { role: 'thief', x: 830, y: 1240, scale: 0.96, emotion: 'exhausted', action: 'idle', flip: true },
      ],
      props: [], hud: { day: 29 }, sfx: [],
    },
    {
      id: 's19', beat: 'climax', camera: 'crash-zoom-in', env: 'living_room',
      text: 'Faltando diez segundos, sonó una alerta del banco.',
      actors: [
        { role: 'bruno', x: 380, y: 1215, scale: 1.0, emotion: 'shocked', action: 'phone' },
      ],
      props: ['phone_deposit'], hud: { day: 30, countdownFrom: 10 }, sfx: ['cash'],
    },
    {
      id: 's20', beat: 'climax', camera: 'camera-shake', env: 'living_room',
      text: 'Para cobrar, debía confirmar un código.',
      actors: [
        { role: 'bruno', x: 380, y: 1215, scale: 1.0, emotion: 'paranoid', action: 'phone' },
      ],
      props: ['phone_deposit'], hud: { day: 30, countdown: true }, sfx: [],
    },

    // ==================== 21-22 GIRO FINAL ====================
    {
      id: 's21', beat: 'giro', camera: 'crash-zoom-in', env: 'living_room',
      text: 'Bruno desbloqueó el celular por reflejo.',
      actors: [
        { role: 'bruno', x: 380, y: 1215, scale: 1.02, emotion: 'neutral', action: 'phone' },
      ],
      props: ['phone_unlocked'], hud: { day: 30, freeze: true }, sfx: [],
    },
    {
      id: 's22', beat: 'giro', camera: 'camera-shake', env: 'living_room',
      text: 'Contrato anulado. Perdió todo a segundos del final.',
      actors: [
        { role: 'bruno', x: 360, y: 1215, scale: 1.02, emotion: 'shocked', action: 'panicking' },
      ],
      props: ['contract_void', 'cash_fly_away'], hud: { day: 30, lost: true }, sfx: ['impact'],
    },
  ],
};
