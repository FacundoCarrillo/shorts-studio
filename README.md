# Shorts Studio v2 — Motor 2.5D Cel-Shaded

Estudio automatizado de historias virales en formato vertical `1080×1920` (9:16, 30 fps) para **YouTube Shorts, TikTok e Instagram Reels**, sin dependencia de imágenes estáticas.

## Arquitectura v2
1. **Guion único (`src/story/current-story.mjs`):** Historias en 3ra persona con premisa absurda, escaladas cada 10s y giro inesperado final, divididas en ~22 micro-escenas de 2.2s–3.0s.
2. **Voz ágil + Timestamps por palabra (`scripts/generate-voiceover.mjs`):**
   - Usa `es-AR-TomasNeural` (`rate: "+18%"`, `pitch: "-2Hz"`).
   - Compactador RMS sample-accurate que elimina silencios internos mayores a `80ms` y exporta `wordTimestamps` + `startFrame`/`endFrame` exactos por micro-escena en `src/data/timeline.json`.
3. **Mezcla de SFX automática (`scripts/mix-master-audio.mjs`):**
   - Inserta automáticamente `sfx-whoosh.wav` sutil en cada corte de micro-escena y `sfx-impact.wav` en el giro final, con *auto-ducking* sobre la cama musical.
4. **Escenarios 2.5D con perspectiva (`src/components/Stage25D.jsx`):**
   - Interiores y exteriores en SVG + CSS 3D con punto de fuga real, paredes con zócalos, pisos de madera y cerámica con líneas de fuga, ventanas con haces de luz, sombras proyectadas y muebles (`cama`, `sillón`, `heladera`, `puerta`, `escritorio`).
   - Controlador `CameraRig` con `pan-left`, `pan-right`, `crash-zoom-in`, `low-angle` y `camera-shake`.
5. **Personajes expresivos (`src/components/Character25D.jsx`):**
   - Cabeza redonda blanca con borde negro grueso (`4px`), extremidades articuladas, respiración constante, parpadeo automático, roles (`dad`, `police`, `thief` con pasamontañas, `minister`, `reporter`) y emociones (`neutral`, `confused`, `angry`, `exhausted` con ojeras, `shocked`, `smirk`).
6. **Subtítulos de 1 palabra (`src/components/OneWordSubtitles.jsx`):**
   - 1 sola palabra centrada en el tercio inferior, sans-serif extra-bold blanca con contorno negro grueso y animación `spring` al aparecer.
