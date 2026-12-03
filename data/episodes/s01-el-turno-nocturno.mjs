// =============================================================================
// TEMPORADA 1: "EL TURNO NOCTURNO" — Guiones hechos a mano (Ep. 1 al 6, ramas A y B)
// Reglas de retención aplicadas en TODOS los episodios:
//   1. Gancho en 0:00 directo a la regla/peligro (prohibido "Un día Bruno...")
//   2. 16 micro-escenas (~2.2s c/u), 108-120 palabras -> 37-42s totales
//   3. 3-4 locaciones 2.5D distintas + alternancia wide/pan/low-angle y closeup
//   4. Cierre viral loop-ready ("¿A o B? Te leo abajo.") + ChoiceOverlay de 3.2s
// =============================================================================

const COMMON = {
  series: 'Bruno vs. Reglas de Supervivencia',
  seasonId: 'S01',
  seasonSlug: 'el-turno-nocturno',
  seasonTitle: 'El Turno Nocturno',
  niche: 'Bruno vs. Reglas de Supervivencia',
  protagonist: 'bruno',
  voice: { name: 'es-AR-TomasNeural', rate: '+10%', pitch: '-2Hz' },
};

const TAGS = ['#Shorts', '#ReglasDeSupervivencia', '#HistoriaInteractiva', '#ElTurnoNocturno', '#Animacion2D'];

function makeChoice(optionA, optionB, riskyOption) {
  return {
    durationSec: 3.2,
    question: '¿QUÉ HACE BRUNO?',
    optionA,
    optionB,
    riskyOption,
    cta: 'COMENTÁ A O B · MAÑANA 19:00 ANIMAMOS LA GANADORA',
  };
}

export function buildS01Episode(epNum, previousChoice = null) {
  const prev = previousChoice === 'B' ? 'B' : 'A';

  // ==================== EPISODIO 1 ====================
  if (epNum === 1) {
    return {
      ...COMMON,
      slug: 's01-ep01-el-turno-nocturno',
      title: 'El Turno Nocturno — Episodio 1: Las 3 Reglas de las 2:03 AM',
      episodeNumber: 1,
      isSeasonFinale: false,
      previousChoice: null,
      choice: makeChoice('Atender el teléfono en silencio', 'Apagar todo y esconderse', 'A'),
      publish: {
        youtubeTitle: '¿Qué hace Bruno a las 2:03 AM? Votá A o B #Shorts',
        socialCaption: 'S01 Ep. 1 de El Turno Nocturno. Suena el teléfono rojo y golpean su puerta al mismo tiempo. ¿A (atender en silencio) o B (apagar todo y esconderse)? Mañana a las 19:00 animo la ganadora.',
        hashtags: TAGS,
      },
      scenes: [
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
          text: 'En el pasillo le entregó tres reglas.',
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
          text: '¿Atender mudo o apagar todo y esconderse?',
          actors: [{ role: 'bruno', x: 450, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '02:03', clockAlert: true },
        },
        {
          id: 's16', beat: 'decision', mood: 'twist', sfx: 'tick',
          camera: 'closeup', env: 'office', prop: 'red_phone_and_knock',
          text: '¿A o B? Te leo abajo.',
          actors: [{ role: 'bruno', x: 450, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '02:03', clockAlert: true },
        },
      ],
    };
  }

  // ==================== EPISODIO 2 ====================
  if (epNum === 2) {
    return {
      ...COMMON,
      slug: 's01-ep02-el-turno-nocturno',
      title: 'El Turno Nocturno — Episodio 2: El Doble en el Pasillo',
      episodeNumber: 2,
      isSeasonFinale: false,
      previousChoice: prev,
      choice: makeChoice('Salir al pasillo con linterna', 'Trabar la puerta con el escritorio', 'A'),
      publish: {
        youtubeTitle: '¡Su doble tiene la llave! Ep. 2 · A o B #Shorts',
        socialCaption: `S01 Ep. 2 (ganó ${prev}). En el pasillo apareció alguien idéntico a Bruno con la llave del puesto. ¿A (salir con linterna) o B (trabar la puerta)? Comentá abajo.`,
        hashtags: TAGS,
      },
      scenes: [
        {
          id: 's01', beat: 'gancho', mood: 'tension', sfx: 'gasp',
          camera: 'closeup', env: 'office', prop: 'cctv_figure',
          text: 'Nunca respondas si oís tu propia voz.',
          actors: [{ role: 'bruno', x: 420, y: 1230, scale: 1.02, emotion: 'shocked', action: 'idle' }],
          hud: { clock: '02:05', clockAlert: true },
        },
        {
          id: 's02', beat: 'gancho', mood: 'tension', sfx: prev === 'A' ? 'phone' : 'heartbeat',
          camera: 'wide', env: 'office', prop: prev === 'A' ? 'red_phone_ring' : 'lights_flicker',
          text: prev === 'A'
            ? 'Ganó A: Bruno atendió mudo y oyó su respiración.'
            : 'Ganó B: apagó todo, se escondió y los golpes pararon.',
          actors: [{ role: 'bruno', x: 400, y: 1230, scale: 1.0, emotion: 'paranoid', action: prev === 'A' ? 'phone' : 'hiding', handProp: prev === 'A' ? 'phone' : null }],
          hud: { clock: '02:05', clockAlert: true },
        },
        {
          id: 's03', beat: 'escalada', mood: 'tension', sfx: 'tick',
          camera: 'closeup', env: 'office', prop: 'cctv_figure',
          text: 'De golpe, la cámara dos se prendió sola.',
          actors: [{ role: 'bruno', x: 420, y: 1230, scale: 1.02, emotion: 'confused', action: 'pointing' }],
          hud: { clock: '02:07', clockAlert: true },
        },
        {
          id: 's04', beat: 'escalada', mood: 'tension', sfx: 'whoosh',
          camera: 'wide', env: 'apartment-hallway',
          text: 'Alguien caminaba despacio por la alfombra roja.',
          actors: [{ role: 'bruno', variant: 'doppelganger', x: 540, y: 1240, scale: 0.94, emotion: 'smirk', action: 'walking' }],
          hud: { clock: '02:08', clockAlert: true },
        },
        {
          id: 's05', beat: 'escalada', mood: 'tension', sfx: 'gasp',
          camera: 'closeup', env: 'apartment-hallway',
          text: 'Llevaba exactamente la misma remera naranja de Bruno.',
          actors: [{ role: 'bruno', variant: 'doppelganger', x: 540, y: 1240, scale: 1.04, emotion: 'smirk', action: 'walking' }],
          hud: { clock: '02:09', clockAlert: true },
        },
        {
          id: 's06', beat: 'escalada', mood: 'tension', sfx: 'heartbeat',
          camera: 'wide', env: 'office', prop: 'cctv_figure',
          text: 'Bruno retrocedió helado mirando el monitor.',
          actors: [{ role: 'bruno', x: 350, y: 1230, scale: 1.0, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '02:11', clockAlert: true },
        },
        {
          id: 's07', beat: 'escalada', mood: 'tension', sfx: 'whoosh',
          camera: 'pan-right', env: 'street-night',
          text: 'Afuera en la calle no pasaba un solo auto.',
          actors: [],
          hud: { clock: '02:13', clockAlert: true },
        },
        {
          id: 's08', beat: 'escalada', mood: 'tension', sfx: 'knock',
          camera: 'low-angle', env: 'apartment-hallway',
          text: 'El doble frenó justo frente a la cámara.',
          actors: [{ role: 'bruno', variant: 'doppelganger', x: 540, y: 1240, scale: 1.06, emotion: 'smirk', action: 'pointing', handProp: 'key' }],
          hud: { clock: '02:15', clockAlert: true },
        },
        {
          id: 's09', beat: 'escalada', mood: 'tension', sfx: 'gasp',
          camera: 'closeup', env: 'apartment-hallway',
          text: 'Levantó la mano y mostró una llave dorada.',
          actors: [{ role: 'bruno', variant: 'doppelganger', x: 540, y: 1240, scale: 1.08, emotion: 'smirk', action: 'pointing', handProp: 'key' }],
          hud: { clock: '02:16', clockAlert: true },
        },
        {
          id: 's10', beat: 'climax', mood: 'twist', sfx: 'tick',
          camera: 'wide', env: 'office', prop: 'door_knock',
          text: 'Era la copia exacta de la puerta del puesto.',
          actors: [{ role: 'bruno', x: 460, y: 1230, scale: 1.0, emotion: 'paranoid', action: 'blocking' }],
          hud: { clock: '02:17', clockAlert: true },
        },
        {
          id: 's11', beat: 'climax', mood: 'twist', sfx: 'knock',
          camera: 'camera-shake', env: 'office', prop: 'door_knock',
          text: 'El metal empezó a girar dentro de la cerradura.',
          actors: [{ role: 'bruno', x: 440, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '02:18', clockAlert: true },
        },
        {
          id: 's12', beat: 'climax', mood: 'twist', sfx: 'heartbeat',
          camera: 'closeup', env: 'office', prop: 'door_knock',
          text: 'Bruno agarró su linterna temblando entero.',
          actors: [{ role: 'bruno', x: 460, y: 1230, scale: 1.02, emotion: 'paranoid', action: 'flashlight', handProp: 'flashlight' }],
          hud: { clock: '02:19', clockAlert: true },
        },
        {
          id: 's13', beat: 'climax', mood: 'twist', sfx: 'gasp',
          camera: 'wide', env: 'apartment-hallway',
          text: 'Si entra, no habrá espacio para escapar.',
          actors: [{ role: 'bruno', variant: 'doppelganger', x: 540, y: 1240, scale: 1.0, emotion: 'angry', action: 'walking', handProp: 'key' }],
          hud: { clock: '02:19', clockAlert: true },
        },
        {
          id: 's14', beat: 'climax', mood: 'twist', sfx: 'knock',
          camera: 'camera-shake', env: 'office', prop: 'door_knock',
          text: 'El pestillo cedió con un clic helado.',
          actors: [{ role: 'bruno', x: 450, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '02:19', clockAlert: true },
        },
        {
          id: 's15', beat: 'decision', mood: 'twist', sfx: 'heartbeat',
          camera: 'closeup', env: 'office', prop: 'door_knock',
          text: '¿Salir a enfrentarlo o trabar la puerta?',
          actors: [{ role: 'bruno', x: 450, y: 1230, scale: 1.02, emotion: 'shocked', action: 'flashlight', handProp: 'flashlight' }],
          hud: { clock: '02:19', clockAlert: true },
        },
        {
          id: 's16', beat: 'decision', mood: 'twist', sfx: 'tick',
          camera: 'closeup', env: 'office', prop: 'door_knock',
          text: '¿A o B? Te leo abajo.',
          actors: [{ role: 'bruno', x: 450, y: 1230, scale: 1.02, emotion: 'shocked', action: 'flashlight', handProp: 'flashlight' }],
          hud: { clock: '02:19', clockAlert: true },
        },
      ],
    };
  }

  // ==================== EPISODIO 3 ====================
  if (epNum === 3) {
    return {
      ...COMMON,
      slug: 's01-ep03-el-turno-nocturno',
      title: 'El Turno Nocturno — Episodio 3: Apagón en el Piso 4',
      episodeNumber: 3,
      isSeasonFinale: false,
      previousChoice: prev,
      choice: makeChoice('Bajar a cortar la térmica', 'Acercarse al ascensor abierto', 'B'),
      publish: {
        youtubeTitle: 'El ascensor subió solo a las 2:47 AM · A o B #Shorts',
        socialCaption: `S01 Ep. 3 (ganó ${prev}). Se cortó la luz del edificio y el ascensor abrió solo en el piso 4. ¿A (cortar la térmica) o B (mirar adentro)? Comentá abajo.`,
        hashtags: TAGS,
      },
      scenes: [
        {
          id: 's01', beat: 'gancho', mood: 'tension', sfx: 'gasp',
          camera: 'closeup', env: 'apartment-hallway', prop: 'shadow_corridor',
          text: 'Si el ascensor sube solo, jamás mires adentro.',
          actors: [{ role: 'bruno', x: 460, y: 1240, scale: 1.02, emotion: 'shocked', action: 'flashlight' }],
          hud: { clock: '02:47', clockAlert: true },
        },
        {
          id: 's02', beat: 'gancho', mood: 'tension', sfx: prev === 'A' ? 'whoosh' : 'boom',
          camera: 'wide', env: prev === 'A' ? 'apartment-hallway' : 'office', prop: 'lights_flicker',
          text: prev === 'A'
            ? 'Ganó A: Bruno salió con linterna y su doble huyó.'
            : 'Ganó B: trabó la puerta y el tablero explotó en chispas.',
          actors: [{ role: 'bruno', x: 430, y: 1235, scale: 1.0, emotion: 'shocked', action: 'flashlight' }],
          hud: { clock: '02:23', clockAlert: true },
        },
        {
          id: 's03', beat: 'escalada', mood: 'tension', sfx: 'whoosh',
          camera: 'pan-left', env: 'street-night',
          text: 'Todo el edificio quedó negro.',
          actors: [{ role: 'bruno', x: 480, y: 1245, scale: 0.96, emotion: 'confused', action: 'idle' }],
          hud: { clock: '02:26', clockAlert: true },
        },
        {
          id: 's04', beat: 'escalada', mood: 'tension', sfx: 'tick',
          camera: 'wide', env: 'apartment-hallway',
          text: 'Solo su linterna cortaba la oscuridad.',
          actors: [{ role: 'bruno', x: 400, y: 1240, scale: 1.0, emotion: 'paranoid', action: 'flashlight' }],
          hud: { clock: '02:30', clockAlert: true },
        },
        {
          id: 's05', beat: 'escalada', mood: 'tension', sfx: 'heartbeat',
          camera: 'closeup', env: 'apartment-hallway',
          text: 'Sin luz, el ascensor empezó a rugir.',
          actors: [{ role: 'bruno', x: 460, y: 1240, scale: 1.02, emotion: 'shocked', action: 'flashlight' }],
          hud: { clock: '02:34', clockAlert: true },
        },
        {
          id: 's06', beat: 'escalada', mood: 'tension', sfx: 'tick',
          camera: 'low-angle', env: 'apartment-hallway',
          text: 'Piso uno. Piso dos. Piso tres.',
          actors: [{ role: 'bruno', x: 450, y: 1240, scale: 1.0, emotion: 'paranoid', action: 'idle' }],
          hud: { clock: '02:39', clockAlert: true },
        },
        {
          id: 's07', beat: 'escalada', mood: 'tension', sfx: 'knock',
          camera: 'wide', env: 'apartment-hallway', prop: 'shadow_corridor',
          text: 'Frenó de golpe en su mismo piso cuatro.',
          actors: [{ role: 'bruno', x: 370, y: 1240, scale: 0.98, emotion: 'shocked', action: 'blocking' }],
          hud: { clock: '02:42', clockAlert: true },
        },
        {
          id: 's08', beat: 'escalada', mood: 'tension', sfx: 'gasp',
          camera: 'closeup', env: 'office', prop: 'lights_flicker',
          text: 'Las puertas metálicas se abrieron chirriando solas.',
          actors: [{ role: 'bruno', x: 440, y: 1230, scale: 1.02, emotion: 'shocked', action: 'idle' }],
          hud: { clock: '02:44', clockAlert: true },
        },
        {
          id: 's09', beat: 'escalada', mood: 'tension', sfx: 'heartbeat',
          camera: 'wide', env: 'apartment-hallway', prop: 'shadow_corridor',
          text: 'Adentro parecía vacío, pero algo brillaba en el piso.',
          actors: [{ role: 'bruno', x: 380, y: 1240, scale: 0.98, emotion: 'confused', action: 'flashlight' }],
          hud: { clock: '02:45', clockAlert: true },
        },
        {
          id: 's10', beat: 'climax', mood: 'twist', sfx: 'phone',
          camera: 'closeup', env: 'apartment-hallway',
          text: 'Su celular vibró con una foto recién sacada.',
          actors: [{ role: 'bruno', x: 460, y: 1240, scale: 1.02, emotion: 'shocked', action: 'phone' }],
          hud: { clock: '02:46', clockAlert: true },
        },
        {
          id: 's11', beat: 'climax', mood: 'twist', sfx: 'gasp',
          camera: 'camera-shake', env: 'apartment-hallway', prop: 'shadow_corridor',
          text: 'Era Bruno de espaldas, sacada desde el ascensor.',
          actors: [{ role: 'bruno', x: 450, y: 1240, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '02:46', clockAlert: true },
        },
        {
          id: 's12', beat: 'climax', mood: 'twist', sfx: 'knock',
          camera: 'wide', env: 'apartment-hallway', prop: 'shadow_corridor',
          text: 'Las puertas empezaron a cerrarse muy despacio.',
          actors: [
            { role: 'bruno', x: 360, y: 1240, scale: 0.98, emotion: 'paranoid', action: 'panicking' },
            { role: 'shadow', x: 650, y: 1185, scale: 0.82, emotion: 'neutral', action: 'idle' },
          ],
          hud: { clock: '02:47', clockAlert: true },
        },
        {
          id: 's13', beat: 'climax', mood: 'twist', sfx: 'heartbeat',
          camera: 'closeup', env: 'apartment-hallway',
          text: 'Si corta la térmica, el sótano está a oscuras.',
          actors: [{ role: 'bruno', x: 450, y: 1240, scale: 1.02, emotion: 'paranoid', action: 'flashlight' }],
          hud: { clock: '02:47', clockAlert: true },
        },
        {
          id: 's14', beat: 'climax', mood: 'twist', sfx: 'gasp',
          camera: 'camera-shake', env: 'apartment-hallway', prop: 'shadow_corridor',
          text: 'Si se acerca al ascensor, rompe el aviso.',
          actors: [{ role: 'bruno', x: 450, y: 1240, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '02:47', clockAlert: true },
        },
        {
          id: 's15', beat: 'decision', mood: 'twist', sfx: 'heartbeat',
          camera: 'closeup', env: 'apartment-hallway', prop: 'shadow_corridor',
          text: '¿Cortar la térmica o mirar el ascensor?',
          actors: [{ role: 'bruno', x: 450, y: 1240, scale: 1.02, emotion: 'shocked', action: 'flashlight' }],
          hud: { clock: '02:47', clockAlert: true },
        },
        {
          id: 's16', beat: 'decision', mood: 'twist', sfx: 'tick',
          camera: 'closeup', env: 'apartment-hallway', prop: 'shadow_corridor',
          text: '¿A o B? Te leo abajo.',
          actors: [{ role: 'bruno', x: 450, y: 1240, scale: 1.02, emotion: 'shocked', action: 'flashlight' }],
          hud: { clock: '02:47', clockAlert: true },
        },
      ],
    };
  }

  // ==================== EPISODIO 4 ====================
  if (epNum === 4) {
    return {
      ...COMMON,
      slug: 's01-ep04-el-turno-nocturno',
      title: 'El Turno Nocturno — Episodio 4: La Cuarta Regla Oculta',
      episodeNumber: 4,
      isSeasonFinale: false,
      previousChoice: prev,
      choice: makeChoice('Dejar entrar al encargado', 'Correr hacia la comisaría', 'A'),
      publish: {
        youtubeTitle: 'La 4ta regla oculta a las 3:12 AM · A o B #Shorts',
        socialCaption: `S01 Ep. 4 (ganó ${prev}). Bruno dio vuelta la hoja y leyó la Regla #4: "No confíes en el encargado tras las 3 AM". Justo golpeó el vidrio. ¿A o B?`,
        hashtags: TAGS,
      },
      scenes: [
        {
          id: 's01', beat: 'gancho', mood: 'tension', sfx: 'gasp',
          camera: 'closeup', env: 'office', prop: 'clock_0100',
          text: 'Había una cuarta regla detrás de la hoja.',
          actors: [{ role: 'bruno', x: 430, y: 1230, scale: 1.02, emotion: 'shocked', action: 'holding_rules' }],
          hud: { clock: '03:12', clockAlert: true },
        },
        {
          id: 's02', beat: 'gancho', mood: 'tension', sfx: 'whoosh',
          camera: 'wide', env: 'apartment-hallway',
          text: prev === 'A'
            ? 'Ganó A: en la térmica halló la libreta anterior.'
            : 'Ganó B: en el ascensor recogió una credencial rota.',
          actors: [{ role: 'bruno', x: 430, y: 1240, scale: 1.0, emotion: 'confused', action: 'flashlight' }],
          hud: { clock: '02:54' },
        },
        {
          id: 's03', beat: 'reglas', mood: 'tension', sfx: 'tick',
          camera: 'closeup', env: 'office',
          text: 'Volvió al puesto y dio vuelta sus reglas.',
          actors: [{ role: 'bruno', x: 420, y: 1230, scale: 1.02, emotion: 'confused', action: 'holding_rules' }],
          hud: { clock: '02:58' },
        },
        {
          id: 's04', beat: 'reglas', mood: 'tension', sfx: 'heartbeat',
          camera: 'wide', env: 'office',
          text: 'Escrito en rojo furioso había un aviso oculto.',
          actors: [{ role: 'bruno', x: 400, y: 1230, scale: 1.0, emotion: 'shocked', action: 'holding_rules' }],
          hud: { clock: '03:00', clockAlert: true, ruleNumber: 4, ruleText: 'A las 3 AM el encargado NO es humano' },
        },
        {
          id: 's05', beat: 'reglas', mood: 'tension', sfx: 'gasp',
          camera: 'closeup', env: 'office',
          text: 'Regla cuatro: tras las tres, no abras al encargado.',
          actors: [{ role: 'bruno', x: 420, y: 1230, scale: 1.02, emotion: 'paranoid', action: 'holding_rules' }],
          hud: { clock: '03:01', clockAlert: true, ruleNumber: 4, ruleText: 'Si vuelve temprano, NO le abras' },
        },
        {
          id: 's06', beat: 'escalada', mood: 'tension', sfx: 'tick',
          camera: 'pan-right', env: 'street-night',
          text: 'Tres y diez: alguien cruzó bajo el farol.',
          actors: [{ role: 'manager', x: 520, y: 1245, scale: 0.98, emotion: 'smirk', action: 'walking' }],
          hud: { clock: '03:10', clockAlert: true },
        },
        {
          id: 's07', beat: 'escalada', mood: 'tension', sfx: 'knock',
          camera: 'wide', env: 'street-night',
          text: 'Era el encargado sonriendo con llaves en mano.',
          actors: [{ role: 'manager', x: 540, y: 1245, scale: 1.02, emotion: 'happy', action: 'pointing' }],
          hud: { clock: '03:11', clockAlert: true },
        },
        {
          id: 's08', beat: 'escalada', mood: 'tension', sfx: 'knock',
          camera: 'closeup', env: 'office', prop: 'door_knock',
          text: 'Golpeó el vidrio: vine a relevarte.',
          actors: [{ role: 'bruno', x: 420, y: 1230, scale: 1.02, emotion: 'shocked', action: 'idle' }],
          hud: { clock: '03:12', clockAlert: true },
        },
        {
          id: 's09', beat: 'escalada', mood: 'tension', sfx: 'gasp',
          camera: 'low-angle', env: 'street-night',
          text: 'Llevaba la misma ropa sin abrigo.',
          actors: [{ role: 'manager', x: 540, y: 1245, scale: 1.04, emotion: 'smirk', action: 'idle' }],
          hud: { clock: '03:12', clockAlert: true },
        },
        {
          id: 's10', beat: 'climax', mood: 'twist', sfx: 'heartbeat',
          camera: 'closeup', env: 'office', prop: 'cctv_figure',
          text: 'Sus ojos nunca parpadeaban.',
          actors: [{ role: 'bruno', x: 430, y: 1230, scale: 1.02, emotion: 'paranoid', action: 'panicking' }],
          hud: { clock: '03:12', clockAlert: true },
        },
        {
          id: 's11', beat: 'climax', mood: 'twist', sfx: 'whoosh',
          camera: 'wide', env: 'police-station',
          text: 'A dos cuadras estaba la comisaría abierta.',
          actors: [{ role: 'police', x: 560, y: 1230, scale: 1.0, emotion: 'neutral', action: 'idle' }],
          hud: { clock: '03:12', clockAlert: true },
        },
        {
          id: 's12', beat: 'climax', mood: 'twist', sfx: 'knock',
          camera: 'camera-shake', env: 'office', prop: 'door_knock',
          text: 'El encargado dejó de sonreír y golpeó más fuerte.',
          actors: [{ role: 'bruno', x: 440, y: 1230, scale: 1.02, emotion: 'shocked', action: 'blocking' }],
          hud: { clock: '03:12', clockAlert: true },
        },
        {
          id: 's13', beat: 'climax', mood: 'twist', sfx: 'heartbeat',
          camera: 'closeup', env: 'office', prop: 'door_knock',
          text: 'Si entra, la regla cuatro se cumple.',
          actors: [{ role: 'bruno', x: 440, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '03:12', clockAlert: true },
        },
        {
          id: 's14', beat: 'climax', mood: 'twist', sfx: 'gasp',
          camera: 'wide', env: 'office', prop: 'door_knock',
          text: 'Si huye a la calle, abandona el puesto.',
          actors: [{ role: 'bruno', x: 450, y: 1230, scale: 1.0, emotion: 'paranoid', action: 'panicking' }],
          hud: { clock: '03:12', clockAlert: true },
        },
        {
          id: 's15', beat: 'decision', mood: 'twist', sfx: 'heartbeat',
          camera: 'closeup', env: 'office', prop: 'door_knock',
          text: '¿Dejarlo pasar o correr a la comisaría?',
          actors: [{ role: 'bruno', x: 450, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '03:12', clockAlert: true },
        },
        {
          id: 's16', beat: 'decision', mood: 'twist', sfx: 'tick',
          camera: 'closeup', env: 'office', prop: 'door_knock',
          text: '¿A o B? Te leo abajo.',
          actors: [{ role: 'bruno', x: 450, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '03:12', clockAlert: true },
        },
      ],
    };
  }

  // ==================== EPISODIO 5 ====================
  if (epNum === 5) {
    return {
      ...COMMON,
      slug: 's01-ep05-el-turno-nocturno',
      title: 'El Turno Nocturno — Episodio 5: La Salida Abierta',
      episodeNumber: 5,
      isSeasonFinale: false,
      previousChoice: prev,
      choice: makeChoice('Subir al auto y escapar', 'Volver y aguantar hasta el alba', 'B'),
      publish: {
        youtubeTitle: '¿Escapa o termina el turno? Ep. 5 · A o B #Shorts',
        socialCaption: `S01 Ep. 5 (ganó ${prev}). Su auto apareció prendido solo en la calle, pero faltan 15 minutos para cobrar. ¿A (escapar) o B (aguantar hasta las 6)?`,
        hashtags: TAGS,
      },
      scenes: [
        {
          id: 's01', beat: 'gancho', mood: 'tension', sfx: 'gasp',
          camera: 'closeup', env: 'street-night',
          text: 'Si la puerta aparece abierta a las tres, escapá.',
          actors: [{ role: 'bruno', x: 480, y: 1245, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '03:45', clockAlert: true },
        },
        {
          id: 's02', beat: 'gancho', mood: 'tension', sfx: 'whoosh',
          camera: 'wide', env: prev === 'A' ? 'office' : 'street-night',
          text: prev === 'A'
            ? 'Ganó A: entró el encargado, pero no tenía sombra.'
            : 'Ganó B: corrió a la comisaría, pero estaba vacía.',
          actors: [{ role: 'bruno', x: 420, y: 1240, scale: 1.0, emotion: 'shocked', action: 'walking' }],
          hud: { clock: '03:22', clockAlert: true },
        },
        {
          id: 's03', beat: 'escalada', mood: 'tension', sfx: 'knock',
          camera: 'pan-left', env: 'apartment-hallway', prop: 'shadow_corridor',
          text: 'Bruno corrió por el pasillo sin mirar atrás.',
          actors: [{ role: 'bruno', x: 470, y: 1240, scale: 1.0, emotion: 'paranoid', action: 'walking' }],
          hud: { clock: '03:28', clockAlert: true },
        },
        {
          id: 's04', beat: 'escalada', mood: 'tension', sfx: 'whoosh',
          camera: 'wide', env: 'street-night',
          text: 'La salida estaba abierta de par en par.',
          actors: [{ role: 'bruno', x: 460, y: 1245, scale: 0.98, emotion: 'confused', action: 'idle' }],
          hud: { clock: '03:32', clockAlert: true },
        },
        {
          id: 's05', beat: 'escalada', mood: 'tension', sfx: 'tick',
          camera: 'closeup', env: 'car-interior',
          text: 'Su auto regulaba solo en la vereda.',
          actors: [{ role: 'bruno', x: 365, y: 1295, scale: 1.05, emotion: 'shocked', action: 'idle' }],
          hud: { clock: '03:36', clockAlert: true },
        },
        {
          id: 's06', beat: 'escalada', mood: 'tension', sfx: 'gasp',
          camera: 'wide', env: 'car-interior',
          text: 'Pero las llaves seguían en su bolsillo.',
          actors: [{ role: 'bruno', x: 365, y: 1295, scale: 1.05, emotion: 'paranoid', action: 'pointing' }],
          hud: { clock: '03:38', clockAlert: true },
        },
        {
          id: 's07', beat: 'escalada', mood: 'tension', sfx: 'phone',
          camera: 'low-angle', env: 'office', prop: 'red_phone_ring',
          text: 'Adentro volvió a sonar el teléfono rojo.',
          actors: [{ role: 'shadow', x: 740, y: 1230, scale: 0.9, emotion: 'neutral', action: 'idle' }],
          hud: { clock: '03:40', clockAlert: true },
        },
        {
          id: 's08', beat: 'escalada', mood: 'tension', sfx: 'heartbeat',
          camera: 'closeup', env: 'street-night',
          text: 'El timbre retumbaba hasta la calle.',
          actors: [{ role: 'bruno', x: 500, y: 1245, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '03:41', clockAlert: true },
        },
        {
          id: 's09', beat: 'climax', mood: 'twist', sfx: 'tick',
          camera: 'wide', env: 'street-night',
          text: 'Faltaban minutos para terminar el turno.',
          actors: [{ role: 'bruno', x: 460, y: 1245, scale: 1.0, emotion: 'exhausted', action: 'idle' }],
          hud: { clock: '03:43', clockAlert: true },
        },
        {
          id: 's10', beat: 'climax', mood: 'twist', sfx: 'knock',
          camera: 'camera-shake', env: 'apartment-hallway', prop: 'shadow_corridor',
          text: 'Todas las puertas se azotaron juntas.',
          actors: [{ role: 'shadow', x: 540, y: 1185, scale: 0.85, emotion: 'neutral', action: 'walking' }],
          hud: { clock: '03:44', clockAlert: true },
        },
        {
          id: 's11', beat: 'climax', mood: 'twist', sfx: 'gasp',
          camera: 'closeup', env: 'street-night',
          text: 'Los faroles empezaron a apagarse.',
          actors: [{ role: 'bruno', x: 490, y: 1245, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '03:44', clockAlert: true },
        },
        {
          id: 's12', beat: 'climax', mood: 'twist', sfx: 'heartbeat',
          camera: 'wide', env: 'car-interior',
          text: 'Si escapa, pierde todo.',
          actors: [{ role: 'bruno', x: 365, y: 1295, scale: 1.05, emotion: 'paranoid', action: 'idle' }],
          hud: { clock: '03:45', clockAlert: true },
        },
        {
          id: 's13', beat: 'climax', mood: 'twist', sfx: 'phone',
          camera: 'camera-shake', env: 'office', prop: 'red_phone_and_knock',
          text: 'Si vuelve, algo lo espera adentro.',
          actors: [{ role: 'bruno', x: 450, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '03:45', clockAlert: true },
        },
        {
          id: 's14', beat: 'climax', mood: 'twist', sfx: 'knock',
          camera: 'closeup', env: 'street-night',
          text: 'Última decisión antes del gran final.',
          actors: [{ role: 'bruno', x: 490, y: 1245, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '03:45', clockAlert: true },
        },
        {
          id: 's15', beat: 'decision', mood: 'twist', sfx: 'heartbeat',
          camera: 'closeup', env: 'street-night',
          text: '¿Escapar en el auto o volver al puesto?',
          actors: [{ role: 'bruno', x: 490, y: 1245, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '03:45', clockAlert: true },
        },
        {
          id: 's16', beat: 'decision', mood: 'twist', sfx: 'tick',
          camera: 'closeup', env: 'street-night',
          text: '¿A o B? Te leo abajo.',
          actors: [{ role: 'bruno', x: 490, y: 1245, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
          hud: { clock: '03:45', clockAlert: true },
        },
      ],
    };
  }

  // ==================== EPISODIO 6 (FINAL DE TEMPORADA 1 -> PUENTE A T2 SUBTE) ====================
  return {
    ...COMMON,
    slug: 's01-ep06-el-turno-nocturno',
    title: 'El Turno Nocturno — Episodio 6: El Verdadero Guardia (Final T1)',
    episodeNumber: 6,
    isSeasonFinale: true,
    previousChoice: prev,
    choice: null,
    publish: {
      youtubeTitle: 'FINAL T1: Lo que grabó la cámara a las 2:03 AM #Shorts',
      socialCaption: `GRAN FINAL de El Turno Nocturno (ganó ${prev}). Bruno sobrevivió al turno, pero al rebobinar las cámaras descubrió la verdad. ¿Qué nota le ponés a la T1? Mañana 19:00 arranca la T2: El Último Subte.`,
      hashtags: TAGS,
    },
    scenes: [
      {
        id: 's01', beat: 'gancho', mood: 'tension', sfx: 'boom',
        camera: 'closeup', env: 'office', prop: 'cctv_figure',
        text: 'El peligro nunca estuvo del otro lado.',
        actors: [{ role: 'bruno', x: 430, y: 1230, scale: 1.02, emotion: 'shocked', action: 'idle' }],
        hud: { clock: '06:00', clockAlert: true },
      },
      {
        id: 's02', beat: 'gancho', mood: 'curious', sfx: 'whoosh',
        camera: 'wide', env: prev === 'A' ? 'car-interior' : 'office',
        text: prev === 'A'
          ? 'Ganó A: aceleró en el auto, pero volvió al edificio.'
          : 'Ganó B: resistió temblando hasta que salió el sol.',
        actors: [{ role: 'bruno', x: prev === 'A' ? 365 : 430, y: prev === 'A' ? 1295 : 1230, scale: 1.02, emotion: 'exhausted', action: 'idle' }],
        hud: { clock: '05:58' },
      },
      {
        id: 's03', beat: 'escalada', mood: 'curious', sfx: 'tick',
        camera: 'pan-right', env: 'street-night',
        text: 'A las seis, el silencio terminó.',
        actors: [{ role: 'bruno', x: 460, y: 1245, scale: 0.98, emotion: 'happy', action: 'celebrating' }],
        hud: { clock: '06:00' },
      },
      {
        id: 's04', beat: 'escalada', mood: 'curious', sfx: 'money',
        camera: 'wide', env: 'office',
        text: 'Bruno sonrió: sobrevivió el turno.',
        actors: [{ role: 'bruno', x: 430, y: 1230, scale: 1.0, emotion: 'happy', action: 'coffee' }],
        hud: { clock: '06:02' },
      },
      {
        id: 's05', beat: 'escalada', mood: 'tension', sfx: 'tick',
        camera: 'closeup', env: 'office', prop: 'cctv_figure',
        text: 'Rebobinó la grabación de las dos.',
        actors: [{ role: 'bruno', x: 420, y: 1230, scale: 1.02, emotion: 'confused', action: 'pointing' }],
        hud: { clock: '02:03' },
      },
      {
        id: 's06', beat: 'escalada', mood: 'tension', sfx: 'gasp',
        camera: 'wide', env: 'apartment-hallway',
        text: 'El pasillo estaba completamente vacío.',
        actors: [{ role: 'bruno', x: 450, y: 1240, scale: 0.98, emotion: 'confused', action: 'idle' }],
        hud: { clock: '02:03' },
      },
      {
        id: 's07', beat: 'escalada', mood: 'tension', sfx: 'heartbeat',
        camera: 'closeup', env: 'office', prop: 'cctv_figure',
        text: 'Nadie había golpeado desde afuera.',
        actors: [{ role: 'bruno', x: 420, y: 1230, scale: 1.02, emotion: 'paranoid', action: 'idle' }],
        hud: { clock: '02:03', clockAlert: true },
      },
      {
        id: 's08', beat: 'climax', mood: 'twist', sfx: 'tick',
        camera: 'wide', env: 'office', prop: 'cctv_figure',
        text: 'Cambió a la cámara interna.',
        actors: [{ role: 'bruno', x: 380, y: 1230, scale: 1.0, emotion: 'shocked', action: 'pointing' }],
        hud: { clock: '02:03', clockAlert: true },
      },
      {
        id: 's09', beat: 'climax', mood: 'twist', sfx: 'gasp',
        camera: 'camera-shake', env: 'office', prop: 'cctv_figure',
        text: 'Se heló al ver la esquina.',
        actors: [
          { role: 'bruno', x: 380, y: 1230, scale: 1.0, emotion: 'shocked', action: 'panicking' },
          { role: 'shadow', x: 640, y: 1215, scale: 1.05, emotion: 'neutral', action: 'idle' },
        ],
        hud: { clock: '02:03', clockAlert: true },
      },
      {
        id: 's10', beat: 'climax', mood: 'twist', sfx: 'boom',
        camera: 'closeup', env: 'office', prop: 'cctv_figure',
        text: 'La sombra estuvo detrás suyo toda la noche.',
        actors: [
          { role: 'bruno', x: 400, y: 1230, scale: 1.02, emotion: 'shocked', action: 'panicking' },
          { role: 'shadow', x: 610, y: 1215, scale: 1.06, emotion: 'neutral', action: 'pointing', flip: true },
        ],
        hud: { clock: '02:03', clockAlert: true },
      },
      {
        id: 's11', beat: 'climax', mood: 'twist', sfx: 'knock',
        camera: 'wide', env: 'office', prop: 'red_phone_ring',
        text: 'Las reglas evitaban que se diera vuelta.',
        actors: [{ role: 'bruno', x: 430, y: 1230, scale: 1.0, emotion: 'shocked', action: 'panicking' }],
        hud: { clock: '06:04', clockAlert: true },
      },
      {
        id: 's12', beat: 'giro', mood: 'twist', sfx: 'whoosh',
        camera: 'pan-right', env: 'street-night',
        text: 'Bruno tiró las llaves y huyó.',
        actors: [{ role: 'bruno', x: 480, y: 1245, scale: 1.0, emotion: 'shocked', action: 'walking' }],
        hud: { clock: '06:05' },
      },
      {
        id: 's13', beat: 'giro', mood: 'twist', sfx: 'heartbeat',
        camera: 'wide', env: 'subway-station',
        text: 'Bajó corriendo al último subte.',
        actors: [{ role: 'bruno', x: 340, y: 1245, scale: 0.98, emotion: 'exhausted', action: 'walking' }],
        hud: { clock: '03:00', clockAlert: true },
      },
      {
        id: 's14', beat: 'giro', mood: 'twist', sfx: 'boom',
        camera: 'closeup', env: 'subway-station', prop: 'nameless_station',
        text: 'Pero el tren llegó sin conductor.',
        actors: [{ role: 'bruno', x: 380, y: 1245, scale: 1.02, emotion: 'shocked', action: 'panicking' }],
        hud: { clock: '03:00', clockAlert: true },
      },
      {
        id: 's15', beat: 'giro', mood: 'twist', sfx: 'heartbeat',
        camera: 'wide', env: 'subway-station',
        text: 'Fin Temporada uno. ¿Qué nota le ponés?',
        actors: [{ role: 'bruno', x: 380, y: 1245, scale: 1.0, emotion: 'shocked', action: 'idle' }],
        hud: { clock: '03:00', clockAlert: true },
      },
      {
        id: 's16', beat: 'giro', mood: 'twist', sfx: 'tick',
        camera: 'closeup', env: 'subway-station',
        text: 'Mañana: El Último Subte.',
        actors: [{ role: 'bruno', x: 380, y: 1245, scale: 1.02, emotion: 'paranoid', action: 'idle' }],
        hud: { clock: '03:00', clockAlert: true },
      },
    ],
  };
}
