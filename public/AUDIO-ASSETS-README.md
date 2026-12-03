# Recursos de Audio Reales (`public/sfx/` y `public/music/`)

El pipeline genera automáticamente respaldos procedurales si falta algún archivo, y **nunca sobrescribe** tus archivos reales (`.wav` o `.mp3`).
Cuando quieras subir el realismo con muestras reales (por ejemplo de Freesound, Pixabay o Epidemic Sound), simplemente soltá tus archivos en estas carpetas respetando los nombres exactos:

## 1. Efectos diegéticos (`public/sfx/`)
Acepta `.wav` o `.mp3` (si existen ambos, prioriza `.wav`):

| Archivo | Uso en el guion (`sfx`) | Descripción sugerida |
| :--- | :--- | :--- |
| `money.wav` / `.mp3` | `"money"` | Caja registradora (*ka-ching!*), billetes o monedas |
| `tick.wav` / `.mp3` | `"tick"` | Reloj / cronómetro mecánico (*tick-tock*) |
| `knock.wav` / `.mp3` | `"knock"` | Golpes firmes en puerta de madera |
| `gasp.wav` / `.mp3` | `"gasp"` | Jadeo / inhalación de sorpresa o susto |
| `heartbeat.wav` / `.mp3` | `"heartbeat"` | Latido profundo de corazón (*lub-dub*) |
| `whoosh.wav` / `.mp3` | *(automático en cortes)* | Transición rápida de aire en cada corte de escena |
| `boom.wav` / `.mp3` | `"boom"` | Impacto cinematográfico grave para el giro final |

## 2. Música por actos (`public/music/`)
El mezclador hace **crossfade automático** entre estas 3 pistas según el `mood` de cada micro-escena y aplica **sidechain ducking** cuando habla cualquier personaje:

| Archivo | `mood` en `current-story.mjs` | Clima sugerido |
| :--- | :--- | :--- |
| `curious.wav` / `.mp3` | `"curious"` | Gancho y fase fácil (pizzicato travieso / intrigante) |
| `tension.wav` / `.mp3` | `"tension"` | Escalada psicológica (suspenso oscuro / pulso constante) |
| `twist.wav` / `.mp3` | `"twist"` | Clímax y giro final (urgente / dramático) |

> **Nota:** Podés usar cualquier frecuencia de muestreo o formato `.mp3`/`.wav`; `scripts/mix-master-audio.mjs` normaliza todo automáticamente a 44.1 kHz estéreo con `ffmpeg`. Para regenerar los respaldos procedurales desde cero: `node scripts/generate-sfx-music.mjs --force`.
