---
name: youtube-shorts-producer
description: Produce 9:16 vertical 2.5D cel-shaded animated Shorts/Reels/TikTok videos enforcing the 4 mandatory studio rules (3rd-person absurd escalating stories, 2.5D cel-shaded round-head minimalist characters with dynamic camera shots, 1-word pop-in subtitles with 4px black border, and zero-silence trimmed TTS + automatic whooshes & ambience).
---

# YouTube Shorts 2.5D Storytelling Pipeline

Every video generated in this studio MUST strictly obey these 4 mandatory rules:

## 1. Guion (3rd-Person Absurd Escalation + Micro-Scenes)
- Write in **third person** with an **absurd premise** (`0–10s`) that **escalates every 10 seconds** (`10–20s`, `20–30s`, `30–40s`, `40–50s`) and closes with an **unexpected twist**.
- Split into **micro-scenes of max 2.5 to 3.0 seconds each** (minimum **18–20 cuts per minute**, typically 20–24 micro-scenes per ~50s Short).
- Define stories declaratively in `src/story/current-story.mjs`.

## 2. Estilo Visual (True 2.5D Cel-Shaded + Camera Angles — NO Static Zoom Images)
- **Never** use flat static images with simple Ken Burns zoom.
- Render multi-plane **2.5D cel-shaded** scenes (`src/components/Stage25D.jsx` + `src/components/Character25D.jsx`):
  - Thick black ink outlines (`strokeWidth: 8–10px`), cel-shaded light/shadow volume, multi-layer parallax (`perspective` + Z-depth layers).
  - Minimalist **round-head, thin-limbed characters** with marked animated facial expressions (`frustrated`, `scheming`, `smug`, `confused`, `shocked`, `panicked`, `deadpan`, `furious`, `mindblown`).
  - Alternate camera framings on every cut: `closeup` (primer plano), `wide` (plano general), and `ground` (vista desde el suelo / contrapicado).

## 3. Subtítulos (1 Word at a Time + 4px Black Outline + Pop-In)
- Show **1 word at a time** (or **at most 2 very short words**, total ≤ 8 chars) centered in the **lower third** (`src/components/OneWordSubtitles.jsx`).
- Thick white sans-serif (`#FFFFFF`, `fontWeight: 900`), **4px visible black border** (`WebkitTextStroke: '8px #000000'` with `paintOrder: 'stroke fill'`), and a subtle **pop-in** scale spring on entry.

## 4. Audio (Zero-Silence Trimming + Scene Whooshes + Ambience)
- Run `node scripts/generate-voiceover.mjs` to synthesize TTS and apply **sample-accurate RMS silence trimming** (eliminating leading, trailing, and internal pauses while remapping word/scene timestamps to the exact millisecond).
- Run `node scripts/generate-sfx-music.mjs` and `node scripts/mix-master-audio.mjs` to inject an automatic **`whoosh` on every micro-scene cut** plus continuous **environmental ambience** (`street`, `office`, `crowd`, `helicopter`, `rain`) crossfaded per scene.
