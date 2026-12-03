---
name: youtube-shorts-producer
description: Produce 9:16 vertical 2.5D cel-shaded animated Shorts/Reels/TikTok episodes for "Bruno vs. Reglas de Supervivencia" enforcing strict retention pacing (38-45s, 0:00 immediate danger/rule hook, 16-18 micro-scenes), 3+ distinct 2.5D locations, 1-2 word highlighted subtitles, 6s A/B voting overlay, single-voice ElevenLabs TTS (<=60ms silence trim), and 3-act diegetic sound design.
---

# YouTube Shorts 2.5D Storytelling Pipeline — "Bruno vs. Reglas de Supervivencia"

Every episode generated in this studio MUST strictly obey these mandatory rules:

## 1. Retención, Ritmo y Gancho 0:00 (38–45s · 16–18 Micro-Escenas)
- **Duración objetivo estricta:** **38 a 45 segundos** (`100–120 palabras`, **16 a 18 micro-escenas** de `~2.2s` cada una).
- **Gancho obligatorio en el segundo 0:00:** **PROHIBIDO** empezar con *"Un día Bruno..."*, *"Había una vez..."* o *"Bruno aceptó..."*. La Escena 1 debe arrancar directo enunciando la regla más inquietante o el peligro inmediato; recién en la Escena 2 se contextualiza dónde está Bruno.
- **Formato seriado interactivo (5 temporadas × 6 episodios = 30 días en `data/season-roadmap.json`):**
  - Episodios 1–5 terminan con votación **A vs B** en los últimos 6 segundos (`ChoiceOverlay.jsx`).
  - Episodio 6 cierra la temporada con final épico/irónico y salta automáticamente a la siguiente temporada + compilado horizontal `1920×1080`.
- Generá automáticamente el episodio del día con `node scripts/write-episode.mjs` (a partir de `data/campaign-state.json` y `data/season-roadmap.json`).

## 2. Estilo Visual (True 2.5D Cel-Shaded + 3+ Locaciones por Video)
- **Nunca** usar imágenes estáticas con zoom plano.
- Cada episodio debe usar **al menos 3 locaciones 2.5D distintas** de `src/components/Stage25D.jsx` (`office`, `apartment-hallway`, `street-night`, `car-interior`, `police-station`, `supermarket`, `subway-station`, `gas-station`) y alternar planos generales (`wide`, `pan-left`, `pan-right`, `low-angle`) con primeros planos expresivos de Bruno (`closeup`, `camera-shake`).

## 3. Subtítulos (1–2 Palabras · Máx 12 Chars) + Overlay de Votación A/B
- Mostrar de a **1 o 2 palabras** (máx. 12 caracteres por bloque) en el tercio inferior (`src/components/OneWordSubtitles.jsx`), letra blanca extra-bold con **borde negro de 4px** y resaltado en verde/amarillo en cifras y palabras clave.
- Últimos **6 segundos** (Ep 1–5): `src/components/ChoiceOverlay.jsx` congela la escena con tensión y muestra `¿QUÉ HACE BRUNO?` + tarjetas `OPCIÓN A` (rojo) y `OPCIÓN B` (azul) abajo, dejando el **centro libre** para el sticker de encuesta de YouTube Shorts.

## 4. Audio (Voz Única ElevenLabs + Recorte <= 60ms + 3 Actos + SFX Diegéticos)
- `node scripts/generate-voiceover.mjs` usa **ElevenLabs API** (`ELEVENLABS_API_KEY` + `ELEVENLABS_VOICE_ID`, modelo `eleven_multilingual_v2`, `/with-timestamps`) con voz única en 3ra persona (`node-edge-tts` como fallback automático) y recorta silencios mayores a **60ms**.
- `node scripts/generate-sfx-music.mjs` y `node scripts/mix-master-audio.mjs` inyectan `whoosh` en cada corte, SFX diegéticos de `public/sfx/` (`money`, `tick`, `knock`, `gasp`, `heartbeat`, `phone`, `boom`) y crossfade entre 3 pistas de `public/music/` (`curious`, `tension`, `twist`) con sidechain ducking.
