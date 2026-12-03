import React from 'react';
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import timeline from '../data/timeline.json';

const FONT = "'Montserrat', 'Segoe UI Black', 'Arial Black', Impact, sans-serif";
const INK = '#0D0F14';
const RED = '#DC2626';
const RED_LIGHT = '#EF4444';
const BLUE = '#2563EB';
const BLUE_LIGHT = '#3B82F6';

/**
 * Interactive A/B Voting Overlay for the final 6 seconds of every episode.
 * - Top: "¿QUÉ HACE BRUNO?" + episode tag + tension countdown bar.
 * - Center (y ~ 380..1300): intentionally CLEAR for the YouTube Shorts poll sticker.
 * - Bottom: two large OPCIÓN A (red) & OPCIÓN B (blue) cards + comment CTA.
 */
export const ChoiceOverlay = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const choice = timeline.choice;
  if (!choice || typeof choice.startFrame !== 'number') return null;
  if (frame < choice.startFrame) return null;

  const localFrame = frame - choice.startFrame;
  const duration = Math.max(1, choice.durationInFrames || 180);

  const headerSpring = spring({
    fps,
    frame: localFrame,
    config: { damping: 13, stiffness: 220, mass: 0.65 },
  });
  const cardASpring = spring({
    fps,
    frame: Math.max(0, localFrame - 4),
    config: { damping: 13, stiffness: 200, mass: 0.7 },
  });
  const cardBSpring = spring({
    fps,
    frame: Math.max(0, localFrame - 8),
    config: { damping: 13, stiffness: 200, mass: 0.7 },
  });

  const barPct = interpolate(localFrame, [0, duration], [100, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const pulseA = 1 + 0.025 * Math.max(0, Math.sin(localFrame * 0.28));
  const pulseB = 1 + 0.025 * Math.max(0, Math.sin(localFrame * 0.28 + Math.PI));
  const flashOpacity = interpolate(localFrame, [0, 8], [0.45, 0], { extrapolateRight: 'clamp' });

  const seasonLabel = timeline.seasonId && timeline.episodeNumber
    ? `${timeline.seasonId} · EP. ${timeline.episodeNumber}${timeline.seasonTitle ? ` · ${timeline.seasonTitle.toUpperCase()}` : ''}`
    : 'BRUNO VS. REGLAS DE SUPERVIVENCIA';

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 75 }}>
      {/* Subtle dramatic vignette + red/blue side edge suspense tint (keeps center visible) */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            'radial-gradient(ellipse at 50% 44%, rgba(6,10,20,0.08) 28%, rgba(6,10,20,0.72) 100%)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          inset: 0,
          boxShadow: 'inset 26px 0 70px rgba(220,38,38,0.34), inset -26px 0 70px rgba(37,99,235,0.34)',
        }}
      />

      {/* Freeze flash on entry */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background: '#FFFFFF',
          opacity: flashOpacity,
        }}
      />

      {/* ==================== TOP HEADER ==================== */}
      <div
        style={{
          position: 'absolute',
          top: 78,
          left: 40,
          right: 168,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          transform: `scale(${interpolate(headerSpring, [0, 1], [0.75, 1])})`,
        }}
      >
        <div
          style={{
            background: '#0F172A',
            border: `4px solid ${INK}`,
            borderRadius: 999,
            padding: '8px 24px',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 24,
            letterSpacing: 1.5,
            color: '#FACC15',
            marginBottom: 14,
            boxShadow: '0 6px 0 rgba(0,0,0,0.4)',
          }}
        >
          {seasonLabel}
        </div>

        <div
          style={{
            background: '#FACC15',
            border: `7px solid ${INK}`,
            borderRadius: 24,
            padding: '14px 36px',
            boxShadow: '0 12px 0 rgba(0,0,0,0.45)',
            transform: 'rotate(-1.5deg)',
          }}
        >
          <span
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 66,
              letterSpacing: 1,
              color: '#FFFFFF',
              WebkitTextStroke: '10px #000000',
              paintOrder: 'stroke fill',
              whiteSpace: 'nowrap',
            }}
          >
            {String(choice.question || '¿QUÉ HACE BRUNO?').toUpperCase()}
          </span>
        </div>

        {/* 6-second tension countdown bar */}
        <div
          style={{
            width: 580,
            height: 16,
            borderRadius: 999,
            background: '#0F172A',
            border: `4px solid ${INK}`,
            overflow: 'hidden',
            marginTop: 18,
            boxShadow: '0 6px 0 rgba(0,0,0,0.35)',
          }}
        >
          <div
            style={{
              width: `${barPct}%`,
              height: '100%',
              background: 'linear-gradient(90deg, #EF4444 0%, #FACC15 50%, #3B82F6 100%)',
            }}
          />
        </div>
      </div>

      {/* CENTER (y ~ 380..1350) IS INTENTIONALLY CLEAR FOR YOUTUBE SHORTS POLL STICKER */}

      {/* ==================== BOTTOM A / B VOTING CARDS ==================== */}
      <div
        style={{
          position: 'absolute',
          left: 40,
          right: 168,
          bottom: 342,
          display: 'flex',
          gap: 18,
          alignItems: 'stretch',
        }}
      >
        {/* OPCIÓN A (ROJO) */}
        <div
          style={{
            flex: 1,
            minHeight: 278,
            background: `linear-gradient(180deg, ${RED_LIGHT} 0%, ${RED} 100%)`,
            border: `7px solid ${INK}`,
            borderRadius: 28,
            padding: '22px 22px 26px',
            boxShadow: '0 14px 0 rgba(0,0,0,0.52)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            transform: `translateY(${interpolate(cardASpring, [0, 1], [220, 0])}px) scale(${pulseA})`,
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              border: `5px solid ${INK}`,
              borderRadius: 16,
              padding: '6px 26px',
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 40,
              color: RED,
              boxShadow: '0 6px 0 rgba(0,0,0,0.28)',
            }}
          >
            OPCIÓN A
          </div>
          <div
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 40,
              lineHeight: 1.12,
              textAlign: 'center',
              color: '#FFFFFF',
              WebkitTextStroke: '7px #000000',
              paintOrder: 'stroke fill',
              textShadow: '0 5px 0 #000000',
              marginTop: 14,
            }}
          >
            {String(choice.optionA || 'ATENDER EN SILENCIO').toUpperCase()}
          </div>
        </div>

        {/* OPCIÓN B (AZUL) */}
        <div
          style={{
            flex: 1,
            minHeight: 278,
            background: `linear-gradient(180deg, ${BLUE_LIGHT} 0%, ${BLUE} 100%)`,
            border: `7px solid ${INK}`,
            borderRadius: 28,
            padding: '22px 22px 26px',
            boxShadow: '0 14px 0 rgba(0,0,0,0.52)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'space-between',
            transform: `translateY(${interpolate(cardBSpring, [0, 1], [220, 0])}px) scale(${pulseB})`,
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              border: `5px solid ${INK}`,
              borderRadius: 16,
              padding: '6px 26px',
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 40,
              color: BLUE,
              boxShadow: '0 6px 0 rgba(0,0,0,0.28)',
            }}
          >
            OPCIÓN B
          </div>
          <div
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 40,
              lineHeight: 1.12,
              textAlign: 'center',
              color: '#FFFFFF',
              WebkitTextStroke: '7px #000000',
              paintOrder: 'stroke fill',
              textShadow: '0 5px 0 #000000',
              marginTop: 14,
            }}
          >
            {String(choice.optionB || 'APAGAR TODO Y ESCONDERSE').toUpperCase()}
          </div>
        </div>
      </div>

      {/* Bottom CTA Strip */}
      <div
        style={{
          position: 'absolute',
          left: 40,
          right: 168,
          bottom: 244,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            background: '#0F172A',
            border: `4px solid ${INK}`,
            borderRadius: 999,
            padding: '10px 22px',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 20,
            color: '#FFFFFF',
            letterSpacing: 0.8,
            whiteSpace: 'nowrap',
            boxShadow: '0 6px 0 rgba(0,0,0,0.4)',
          }}
        >
          {String(choice.cta || 'COMENTÁ A O B · MAÑANA ANIMAMOS LA GANADORA').toUpperCase()}
        </div>
      </div>
    </AbsoluteFill>
  );
};
