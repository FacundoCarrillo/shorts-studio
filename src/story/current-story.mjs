// Generado automáticamente por scripts/write-episode.mjs
// Serie: Bruno vs. Reglas de Supervivencia | S01 "El Turno Nocturno" | Episodio 1/6
// Decisión previa aplicada: ninguna (inicio de temporada)

export const STORY = {
  "channel": "bruno",
  "series": "Bruno vs. Reglas de Supervivencia",
  "seasonId": "S01",
  "seasonSlug": "el-turno-nocturno",
  "seasonTitle": "El Turno Nocturno",
  "niche": "Bruno vs. Reglas de Supervivencia",
  "protagonist": "bruno",
  "voice": {
    "name": "es-AR-TomasNeural",
    "rate": "+10%",
    "pitch": "-2Hz"
  },
  "slug": "s01-ep01-el-turno-nocturno",
  "title": "El Turno Nocturno — Episodio 1: Las 3 Reglas de las 2:03 AM",
  "episodeNumber": 1,
  "isSeasonFinale": false,
  "previousChoice": null,
  "choice": {
    "durationSec": 3.2,
    "question": "¿QUÉ HACE BRUNO?",
    "optionA": "Atender el teléfono en silencio",
    "optionB": "Apagar todo y esconderse",
    "riskyOption": "A",
    "cta": "COMENTÁ A O B · MAÑANA 19:00 ANIMAMOS LA GANADORA"
  },
  "publish": {
    "youtubeTitle": "¿Qué hace Bruno a las 2:03 AM? Votá A o B #Shorts",
    "socialCaption": "S01 Ep. 1 de El Turno Nocturno. Suena el teléfono rojo y golpean su puerta al mismo tiempo. ¿A (atender en silencio) o B (apagar todo y esconderse)? Mañana a las 19:00 animo la ganadora.",
    "hashtags": [
      "#Shorts",
      "#ReglasDeSupervivencia",
      "#HistoriaInteractiva",
      "#ElTurnoNocturno",
      "#Animacion2D"
    ]
  },
  "scenes": [
    {
      "id": "s01",
      "beat": "gancho",
      "mood": "tension",
      "sfx": "phone",
      "camera": "closeup",
      "env": "office",
      "prop": "red_phone_ring",
      "text": "Si suena el teléfono rojo, jamás hables.",
      "actors": [
        {
          "role": "bruno",
          "x": 430,
          "y": 1230,
          "scale": 1.02,
          "emotion": "shocked",
          "action": "idle"
        }
      ],
      "hud": {
        "clock": "02:03",
        "clockAlert": true
      }
    },
    {
      "id": "s02",
      "beat": "gancho",
      "mood": "curious",
      "sfx": "tick",
      "camera": "wide",
      "env": "car-interior",
      "text": "Bruno llegó de noche a cuidar un edificio.",
      "actors": [
        {
          "role": "bruno",
          "x": 365,
          "y": 1295,
          "scale": 1.05,
          "emotion": "neutral",
          "action": "idle"
        }
      ],
      "hud": {
        "clock": "23:54"
      }
    },
    {
      "id": "s03",
      "beat": "reglas",
      "mood": "curious",
      "sfx": "whoosh",
      "camera": "pan-right",
      "env": "street-night",
      "text": "Pagaban fortuna, pero el encargado temblaba.",
      "actors": [
        {
          "role": "bruno",
          "x": 380,
          "y": 1245,
          "scale": 0.98,
          "emotion": "confused",
          "action": "walking"
        },
        {
          "role": "manager",
          "x": 760,
          "y": 1245,
          "scale": 0.98,
          "emotion": "paranoid",
          "action": "holding_rules",
          "flip": true
        }
      ],
      "hud": {
        "clock": "23:58"
      }
    },
    {
      "id": "s04",
      "beat": "reglas",
      "mood": "curious",
      "sfx": "tick",
      "camera": "wide",
      "env": "apartment-hallway",
      "text": "En el pasillo le entregó tres reglas.",
      "actors": [
        {
          "role": "bruno",
          "x": 360,
          "y": 1240,
          "scale": 0.98,
          "emotion": "confused",
          "action": "holding_rules"
        },
        {
          "role": "manager",
          "x": 740,
          "y": 1240,
          "scale": 0.98,
          "emotion": "shocked",
          "action": "pointing",
          "flip": true
        }
      ],
      "hud": {
        "clock": "00:02"
      }
    },
    {
      "id": "s05",
      "beat": "reglas",
      "mood": "tension",
      "sfx": "tick",
      "camera": "closeup",
      "env": "office",
      "prop": "clock_0015",
      "text": "Uno: no mires monitores tras las dos.",
      "actors": [
        {
          "role": "bruno",
          "x": 400,
          "y": 1230,
          "scale": 1,
          "emotion": "neutral",
          "action": "holding_rules"
        }
      ],
      "hud": {
        "clock": "00:15",
        "ruleNumber": 1,
        "ruleText": "No mires monitores tras las 2:00"
      }
    },
    {
      "id": "s06",
      "beat": "reglas",
      "mood": "tension",
      "sfx": "gasp",
      "camera": "wide",
      "env": "office",
      "prop": "clock_0015",
      "text": "Dos: el teléfono rojo se atiende mudo.",
      "actors": [
        {
          "role": "bruno",
          "x": 410,
          "y": 1230,
          "scale": 1,
          "emotion": "confused",
          "action": "pointing"
        }
      ],
      "hud": {
        "clock": "00:16",
        "ruleNumber": 2,
        "ruleText": "Teléfono rojo: atendé en silencio"
      }
    },
    {
      "id": "s07",
      "beat": "reglas",
      "mood": "tension",
      "sfx": "knock",
      "camera": "low-angle",
      "env": "office",
      "prop": "clock_0015",
      "text": "Tres: pase lo que pase, no abras.",
      "actors": [
        {
          "role": "bruno",
          "x": 370,
          "y": 1230,
          "scale": 1,
          "emotion": "shocked",
          "action": "blocking"
        }
      ],
      "hud": {
        "clock": "00:17",
        "ruleNumber": 3,
        "ruleText": "Jamás abras la puerta"
      }
    },
    {
      "id": "s08",
      "beat": "escalada",
      "mood": "curious",
      "sfx": "tick",
      "camera": "closeup",
      "env": "office",
      "prop": "clock_0100",
      "text": "A la una, Bruno se rió tomando café.",
      "actors": [
        {
          "role": "bruno",
          "x": 410,
          "y": 1230,
          "scale": 1,
          "emotion": "smirk",
          "action": "coffee"
        }
      ],
      "hud": {
        "clock": "01:00"
      }
    },
    {
      "id": "s09",
      "beat": "escalada",
      "mood": "tension",
      "sfx": "heartbeat",
      "camera": "wide",
      "env": "office",
      "prop": "lights_flicker",
      "text": "A las dos, las luces fallaron.",
      "actors": [
        {
          "role": "bruno",
          "x": 370,
          "y": 1230,
          "scale": 0.98,
          "emotion": "confused",
          "action": "idle"
        }
      ],
      "hud": {
        "clock": "02:00",
        "clockAlert": true
      }
    },
    {
      "id": "s10",
      "beat": "escalada",
      "mood": "tension",
      "sfx": "knock",
      "camera": "pan-left",
      "env": "apartment-hallway",
      "prop": "shadow_corridor",
      "text": "En el pasillo oscuro se oyeron pasos.",
      "actors": [
        {
          "role": "shadow",
          "x": 540,
          "y": 1180,
          "scale": 0.78,
          "emotion": "neutral",
          "action": "walking"
        }
      ],
      "hud": {
        "clock": "02:01",
        "clockAlert": true
      }
    },
    {
      "id": "s11",
      "beat": "escalada",
      "mood": "tension",
      "sfx": "gasp",
      "camera": "closeup",
      "env": "office",
      "prop": "cctv_figure",
      "text": "En cámara había una sombra afuera.",
      "actors": [
        {
          "role": "bruno",
          "x": 390,
          "y": 1230,
          "scale": 1.02,
          "emotion": "shocked",
          "action": "panicking"
        }
      ],
      "hud": {
        "clock": "02:02",
        "clockAlert": true
      }
    },
    {
      "id": "s12",
      "beat": "climax",
      "mood": "twist",
      "sfx": "phone",
      "camera": "camera-shake",
      "env": "office",
      "prop": "red_phone_ring",
      "text": "Dos y tres: sonó el teléfono rojo.",
      "actors": [
        {
          "role": "bruno",
          "x": 390,
          "y": 1230,
          "scale": 1,
          "emotion": "paranoid",
          "action": "pointing"
        }
      ],
      "hud": {
        "clock": "02:03",
        "clockAlert": true
      }
    },
    {
      "id": "s13",
      "beat": "climax",
      "mood": "twist",
      "sfx": "knock",
      "camera": "wide",
      "env": "office",
      "prop": "red_phone_and_knock",
      "text": "Y golpearon su puerta con furia.",
      "actors": [
        {
          "role": "bruno",
          "x": 430,
          "y": 1230,
          "scale": 0.98,
          "emotion": "shocked",
          "action": "panicking"
        }
      ],
      "hud": {
        "clock": "02:03",
        "clockAlert": true
      }
    },
    {
      "id": "s14",
      "beat": "climax",
      "mood": "twist",
      "sfx": "heartbeat",
      "camera": "closeup",
      "env": "office",
      "prop": "red_phone_and_knock",
      "text": "Si atiende, lo oyen; si no, pierde.",
      "actors": [
        {
          "role": "bruno",
          "x": 440,
          "y": 1230,
          "scale": 1.02,
          "emotion": "paranoid",
          "action": "hiding"
        }
      ],
      "hud": {
        "clock": "02:03",
        "clockAlert": true
      }
    },
    {
      "id": "s15",
      "beat": "decision",
      "mood": "twist",
      "sfx": "phone",
      "camera": "closeup",
      "env": "office",
      "prop": "red_phone_and_knock",
      "text": "¿Atender mudo o apagar todo y esconderse?",
      "actors": [
        {
          "role": "bruno",
          "x": 450,
          "y": 1230,
          "scale": 1.02,
          "emotion": "shocked",
          "action": "panicking"
        }
      ],
      "hud": {
        "clock": "02:03",
        "clockAlert": true
      }
    },
    {
      "id": "s16",
      "beat": "decision",
      "mood": "twist",
      "sfx": "tick",
      "camera": "closeup",
      "env": "office",
      "prop": "red_phone_and_knock",
      "text": "¿A o B? Te leo abajo.",
      "actors": [
        {
          "role": "bruno",
          "x": 450,
          "y": 1230,
          "scale": 1.02,
          "emotion": "shocked",
          "action": "panicking"
        }
      ],
      "hud": {
        "clock": "02:03",
        "clockAlert": true
      }
    }
  ]
};
