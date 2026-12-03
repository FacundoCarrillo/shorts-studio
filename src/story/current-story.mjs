// Generado automáticamente por scripts/write-episode.mjs
// Serie: Bruno vs. Reglas de Supervivencia | S01 "El Turno Nocturno" | Episodio 2/6
// Decisión previa aplicada: A

export const STORY = {
  "channel": "bruno",
  "visualTheme": "bruno-toon-3d",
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
  "slug": "s01-ep02-el-turno-nocturno",
  "title": "El Turno Nocturno — Episodio 2: El Doble en el Pasillo",
  "episodeNumber": 2,
  "isSeasonFinale": false,
  "previousChoice": "A",
  "choice": {
    "durationSec": 3.2,
    "question": "¿QUÉ HACE BRUNO?",
    "optionA": "Salir al pasillo con linterna",
    "optionB": "Trabar la puerta con el escritorio",
    "riskyOption": "A",
    "cta": "COMENTÁ A O B · MAÑANA 19:00 ANIMAMOS LA GANADORA"
  },
  "publish": {
    "youtubeTitle": "¡Su doble tiene la llave! Ep. 2 · A o B #Shorts",
    "socialCaption": "S01 Ep. 2 (ganó A). En el pasillo apareció alguien idéntico a Bruno con la llave del puesto. ¿A (salir con linterna) o B (trabar la puerta)? Comentá abajo.",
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
      "sfx": "gasp",
      "camera": "closeup",
      "env": "office",
      "prop": "cctv_figure",
      "text": "Nunca respondas si oís tu propia voz.",
      "actors": [
        {
          "role": "bruno",
          "x": 420,
          "y": 1230,
          "scale": 1.02,
          "emotion": "shocked",
          "action": "idle"
        }
      ],
      "hud": {
        "clock": "02:05",
        "clockAlert": true
      },
      "cameraPreset": "crash-zoom"
    },
    {
      "id": "s02",
      "beat": "gancho",
      "mood": "tension",
      "sfx": "phone",
      "camera": "wide",
      "env": "office",
      "prop": "red_phone_ring",
      "text": "Ganó A: Bruno atendió mudo y oyó su respiración.",
      "actors": [
        {
          "role": "bruno",
          "x": 400,
          "y": 1230,
          "scale": 1,
          "emotion": "paranoid",
          "action": "phone",
          "handProp": "phone"
        }
      ],
      "hud": {
        "clock": "02:05",
        "clockAlert": true
      },
      "cameraPreset": "orbit-dron"
    },
    {
      "id": "s03",
      "beat": "escalada",
      "mood": "tension",
      "sfx": "tick",
      "camera": "closeup",
      "env": "office",
      "prop": "cctv_figure",
      "text": "De golpe, la cámara dos se prendió sola.",
      "actors": [
        {
          "role": "bruno",
          "x": 420,
          "y": 1230,
          "scale": 1.02,
          "emotion": "confused",
          "action": "pointing"
        }
      ],
      "hud": {
        "clock": "02:07",
        "clockAlert": true
      },
      "cameraPreset": "pull-back"
    },
    {
      "id": "s04",
      "beat": "escalada",
      "mood": "tension",
      "sfx": "whoosh",
      "camera": "wide",
      "env": "apartment-hallway",
      "text": "Alguien caminaba despacio por la alfombra roja.",
      "actors": [
        {
          "role": "bruno",
          "variant": "doppelganger",
          "x": 540,
          "y": 1240,
          "scale": 0.94,
          "emotion": "smirk",
          "action": "walking"
        }
      ],
      "hud": {
        "clock": "02:08",
        "clockAlert": true
      },
      "cameraPreset": "aerial-reveal"
    },
    {
      "id": "s05",
      "beat": "escalada",
      "mood": "tension",
      "sfx": "gasp",
      "camera": "closeup",
      "env": "apartment-hallway",
      "text": "Llevaba exactamente la misma remera naranja de Bruno.",
      "actors": [
        {
          "role": "bruno",
          "variant": "doppelganger",
          "x": 540,
          "y": 1240,
          "scale": 1.04,
          "emotion": "smirk",
          "action": "walking"
        }
      ],
      "hud": {
        "clock": "02:09",
        "clockAlert": true
      },
      "cameraPreset": "fly-through"
    },
    {
      "id": "s06",
      "beat": "escalada",
      "mood": "tension",
      "sfx": "heartbeat",
      "camera": "wide",
      "env": "office",
      "prop": "cctv_figure",
      "text": "Bruno retrocedió helado mirando el monitor.",
      "actors": [
        {
          "role": "bruno",
          "x": 350,
          "y": 1230,
          "scale": 1,
          "emotion": "shocked",
          "action": "panicking"
        }
      ],
      "hud": {
        "clock": "02:11",
        "clockAlert": true
      },
      "cameraPreset": "orbit-dron"
    },
    {
      "id": "s07",
      "beat": "escalada",
      "mood": "tension",
      "sfx": "whoosh",
      "camera": "pan-right",
      "env": "street-night",
      "text": "Afuera en la calle no pasaba un solo auto.",
      "actors": [],
      "hud": {
        "clock": "02:13",
        "clockAlert": true
      },
      "cameraPreset": "fly-through"
    },
    {
      "id": "s08",
      "beat": "escalada",
      "mood": "tension",
      "sfx": "knock",
      "camera": "low-angle",
      "env": "apartment-hallway",
      "text": "El doble frenó justo frente a la cámara.",
      "actors": [
        {
          "role": "bruno",
          "variant": "doppelganger",
          "x": 540,
          "y": 1240,
          "scale": 1.06,
          "emotion": "smirk",
          "action": "pointing",
          "handProp": "key"
        }
      ],
      "hud": {
        "clock": "02:15",
        "clockAlert": true
      },
      "cameraPreset": "aerial-reveal"
    },
    {
      "id": "s09",
      "beat": "escalada",
      "mood": "tension",
      "sfx": "gasp",
      "camera": "closeup",
      "env": "apartment-hallway",
      "text": "Levantó la mano y mostró una llave dorada.",
      "actors": [
        {
          "role": "bruno",
          "variant": "doppelganger",
          "x": 540,
          "y": 1240,
          "scale": 1.08,
          "emotion": "smirk",
          "action": "pointing",
          "handProp": "key"
        }
      ],
      "hud": {
        "clock": "02:16",
        "clockAlert": true
      },
      "cameraPreset": "fly-through"
    },
    {
      "id": "s10",
      "beat": "climax",
      "mood": "twist",
      "sfx": "tick",
      "camera": "wide",
      "env": "office",
      "prop": "door_knock",
      "text": "Era la copia exacta de la puerta del puesto.",
      "actors": [
        {
          "role": "bruno",
          "x": 460,
          "y": 1230,
          "scale": 1,
          "emotion": "paranoid",
          "action": "blocking"
        }
      ],
      "hud": {
        "clock": "02:17",
        "clockAlert": true
      },
      "cameraPreset": "orbit-dron"
    },
    {
      "id": "s11",
      "beat": "climax",
      "mood": "twist",
      "sfx": "knock",
      "camera": "camera-shake",
      "env": "office",
      "prop": "door_knock",
      "text": "El metal empezó a girar dentro de la cerradura.",
      "actors": [
        {
          "role": "bruno",
          "x": 440,
          "y": 1230,
          "scale": 1.02,
          "emotion": "shocked",
          "action": "panicking"
        }
      ],
      "hud": {
        "clock": "02:18",
        "clockAlert": true
      },
      "cameraPreset": "crash-zoom"
    },
    {
      "id": "s12",
      "beat": "climax",
      "mood": "twist",
      "sfx": "heartbeat",
      "camera": "closeup",
      "env": "office",
      "prop": "door_knock",
      "text": "Bruno agarró su linterna temblando entero.",
      "actors": [
        {
          "role": "bruno",
          "x": 460,
          "y": 1230,
          "scale": 1.02,
          "emotion": "paranoid",
          "action": "flashlight",
          "handProp": "flashlight"
        }
      ],
      "hud": {
        "clock": "02:19",
        "clockAlert": true
      },
      "cameraPreset": "pull-back"
    },
    {
      "id": "s13",
      "beat": "climax",
      "mood": "twist",
      "sfx": "gasp",
      "camera": "wide",
      "env": "apartment-hallway",
      "text": "Si entra, no habrá espacio para escapar.",
      "actors": [
        {
          "role": "bruno",
          "variant": "doppelganger",
          "x": 540,
          "y": 1240,
          "scale": 1,
          "emotion": "angry",
          "action": "walking",
          "handProp": "key"
        }
      ],
      "hud": {
        "clock": "02:19",
        "clockAlert": true
      },
      "cameraPreset": "fly-through"
    },
    {
      "id": "s14",
      "beat": "climax",
      "mood": "twist",
      "sfx": "knock",
      "camera": "camera-shake",
      "env": "office",
      "prop": "door_knock",
      "text": "El pestillo cedió con un clic helado.",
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
        "clock": "02:19",
        "clockAlert": true
      },
      "cameraPreset": "crash-zoom"
    },
    {
      "id": "s15",
      "beat": "decision",
      "mood": "twist",
      "sfx": "heartbeat",
      "camera": "closeup",
      "env": "office",
      "prop": "door_knock",
      "text": "¿Salir a enfrentarlo o trabar la puerta?",
      "actors": [
        {
          "role": "bruno",
          "x": 450,
          "y": 1230,
          "scale": 1.02,
          "emotion": "shocked",
          "action": "flashlight",
          "handProp": "flashlight"
        }
      ],
      "hud": {
        "clock": "02:19",
        "clockAlert": true
      },
      "cameraPreset": "pull-back"
    },
    {
      "id": "s16",
      "beat": "decision",
      "mood": "twist",
      "sfx": "tick",
      "camera": "closeup",
      "env": "office",
      "prop": "door_knock",
      "text": "¿A o B? Te leo abajo.",
      "actors": [
        {
          "role": "bruno",
          "x": 450,
          "y": 1230,
          "scale": 1.02,
          "emotion": "shocked",
          "action": "flashlight",
          "handProp": "flashlight"
        }
      ],
      "hud": {
        "clock": "02:19",
        "clockAlert": true
      },
      "cameraPreset": "crash-zoom"
    }
  ]
};
