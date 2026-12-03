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
  const pulseA = 1 + 0.02 * Math.max(0, Math.sin(localFrame * 0.28));
  const pulseB = 1 + 0.02 * Math.max(0, Math.sin(localFrame * 0.28 + Math.PI));
  const flashOpacity = interpolate(localFrame, [0, 8], [0.45, 0], { extrapolateRight: 'clamp' });

  // Animated 3-second numeric countdown (3 -> 2 -> 1)
  const stepFrames = Math.max(1, duration / 3);
  const countdownNum = Math.max(1, 3 - Math.floor(localFrame / stepFrames));
  const tickLocalFrame = Math.floor(localFrame % stepFrames);
  const tickSpring = spring({
    fps,
    frame: tickLocalFrame,
    config: { damping: 11, stiffness: 260, mass: 0.55 },
  });
  const countdownColor = countdownNum === 1 ? '#EF4444' : countdownNum === 2 ? '#F97316' : '#FACC15';

  const optAText = String(choice.optionA || 'ATENDER EN SILENCIO').toUpperCase();
  const optBText = String(choice.optionB || 'APAGAR TODO Y ESCONDERSE').toUpperCase();
  const fitOptionFont = (txt) => (txt.length > 26 ? 25 : txt.length > 20 ? 28 : txt.length > 14 ? 32 : 35);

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
            'radial-gradient(ellipse at 50% 44%, rgba(6,10,20,0.06) 28%, rgba(6,10,20,0.72) 100%)',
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

      {/* ==================== TOP HEADER + 3s COUNTDOWN ==================== */}
      <div
        style={{
          position: 'absolute',
          top: 74,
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
            padding: '6px 22px',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 22,
            letterSpacing: 1.2,
            color: '#FACC15',
            marginBottom: 12,
            boxShadow: '0 6px 0 rgba(0,0,0,0.4)',
            maxWidth: '100%',
            textAlign: 'center',
          }}
        >
          {seasonLabel}
        </div>

        <div
          style={{
            background: '#FACC15',
            border: `6px solid ${INK}`,
            borderRadius: 22,
            padding: '12px 28px',
            boxShadow: '0 10px 0 rgba(0,0,0,0.45)',
            transform: 'rotate(-1.2deg)',
            maxWidth: '100%',
            boxSizing: 'border-box',
          }}
        >
          <span
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 54,
              letterSpacing: 0.8,
              color: '#FFFFFF',
              WebkitTextStroke: '8px #000000',
              paintOrder: 'stroke fill',
              whiteSpace: 'nowrap',
            }}
          >
            {String(choice.question || '¿QUÉ HACE BRUNO?').toUpperCase()}
          </span>
        </div>

        {/* Tension countdown bar + animated 3-second timer badge */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 16,
            marginTop: 16,
            width: '92%',
            maxWidth: 660,
          }}
        >
          <div
            style={{
              flex: 1,
              height: 18,
              borderRadius: 999,
              background: '#0F172A',
              border: `4px solid ${INK}`,
              overflow: 'hidden',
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

          <div
            style={{
              width: 68,
              height: 68,
              borderRadius: '50%',
              background: '#0F172A',
              border: `5px solid ${countdownColor}`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 40,
              color: countdownColor,
              boxShadow: `0 0 22px ${countdownColor}99, 0 6px 0 rgba(0,0,0,0.45)`,
              transform: `scale(${interpolate(tickSpring, [0, 1], [1.35, 1])})`,
              flexShrink: 0,
            }}
          >
            {countdownNum}
          </div>
        </div>
      </div>

      {/* CENTER (y ~ 390..1280) IS CLEAR FOR BRUNO'S EYES ZOOM & YOUTUBE SHORTS POLL STICKER */}

      {/* ==================== BOTTOM A / B VOTING CARDS (ZERO CROPPING) ==================== */}
      <div
        style={{
          position: 'absolute',
          left: 40,
          right: 168,
          bottom: 330,
          display: 'flex',
          gap: 16,
          alignItems: 'stretch',
        }}
      >
        {/* OPCIÓN A (ROJO) */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 244,
            boxSizing: 'border-box',
            background: `linear-gradient(180deg, ${RED_LIGHT} 0%, ${RED} 100%)`,
            border: `6px solid ${INK}`,
            borderRadius: 24,
            padding: '16px 14px 20px',
            boxShadow: '0 12px 0 rgba(0,0,0,0.52)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            transform: `translateY(${interpolate(cardASpring, [0, 1], [220, 0])}px) scale(${pulseA})`,
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              border: `4px solid ${INK}`,
              borderRadius: 14,
              padding: '5px 18px',
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 30,
              color: RED,
              whiteSpace: 'nowrap',
              boxShadow: '0 5px 0 rgba(0,0,0,0.28)',
            }}
          >
            OPCIÓN A
          </div>
          <div
            style={{
              width: '100%',
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: fitOptionFont(optAText),
              lineHeight: 1.15,
              textAlign: 'center',
              color: '#FFFFFF',
              WebkitTextStroke: '5px #000000',
              paintOrder: 'stroke fill',
              textShadow: '0 4px 0 #000000',
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
            }}
          >
            {optAText}
          </div>
        </div>

        {/* OPCIÓN B (AZUL) */}
        <div
          style={{
            flex: 1,
            minWidth: 0,
            minHeight: 244,
            boxSizing: 'border-box',
            background: `linear-gradient(180deg, ${BLUE_LIGHT} 0%, ${BLUE} 100%)`,
            border: `6px solid ${INK}`,
            borderRadius: 24,
            padding: '16px 14px 20px',
            boxShadow: '0 12px 0 rgba(0,0,0,0.52)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 14,
            transform: `translateY(${interpolate(cardBSpring, [0, 1], [220, 0])}px) scale(${pulseB})`,
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              border: `4px solid ${INK}`,
              borderRadius: 14,
              padding: '5px 18px',
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 30,
              color: BLUE,
              whiteSpace: 'nowrap',
              boxShadow: '0 5px 0 rgba(0,0,0,0.28)',
            }}
          >
            OPCIÓN B
          </div>
          <div
            style={{
              width: '100%',
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: fitOptionFont(optBText),
              lineHeight: 1.15,
              textAlign: 'center',
              color: '#FFFFFF',
              WebkitTextStroke: '5px #000000',
              paintOrder: 'stroke fill',
              textShadow: '0 4px 0 #000000',
              overflowWrap: 'break-word',
              wordBreak: 'break-word',
            }}
          >
            {optBText}
          </div>
        </div>
      </div>

      {/* Bottom CTA Strip (respects >= 240px bottom safe zone) */}
      <div
        style={{
          position: 'absolute',
          left: 40,
          right: 168,
          bottom: 246,
          display: 'flex',
          justifyContent: 'center',
        }}
      >
        <div
          style={{
            background: '#0F172A',
            border: `4px solid ${INK}`,
            borderRadius: 999,
            padding: '8px 18px',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 18,
            color: '#FFFFFF',
            letterSpacing: 0.6,
            textAlign: 'center',
            maxWidth: '100%',
            boxSizing: 'border-box',
            boxShadow: '0 6px 0 rgba(0,0,0,0.4)',
          }}
        >
          {String(choice.cta || 'COMENTÁ A O B · MAÑANA ANIMAMOS LA GANADORA').toUpperCase()}
        </div>
      </div>
    </AbsoluteFill>
  );
};
