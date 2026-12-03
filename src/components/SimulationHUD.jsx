import React from 'react';
import { interpolate, spring, useVideoConfig } from 'remotion';

const FONT = "'Montserrat', 'Segoe UI Black', 'Arial Black', Impact, sans-serif";
const MONO = "'Consolas', 'Courier New', monospace";
const INK = '#0D0F14';

const LEVEL_COLORS = {
  ok: { border: '#38BDF8', text: '#38BDF8', bg: 'rgba(15, 23, 42, 0.94)', glow: 'rgba(56, 189, 248, 0.35)' },
  warn: { border: '#FACC15', text: '#FACC15', bg: 'rgba(28, 22, 10, 0.94)', glow: 'rgba(250, 204, 21, 0.4)' },
  danger: { border: '#EF4444', text: '#FCA5A5', bg: 'rgba(40, 10, 14, 0.95)', glow: 'rgba(239, 68, 68, 0.55)' },
};

/**
 * Dynamic scientific simulation HUD for "¿Qué Pasaría Si...?" Shorts.
 * Displays a chronological temporal progress bar (e.g. HORA 0 -> HORA 24 -> DÍA 4 -> DÍA 11)
 * and live physical/scientific telemetry tags (PULSO, TEMPERATURA, VELOCIDAD, etc.).
 */
export const SimulationHUD = ({
  milestones = ['FASE 1', 'FASE 2', 'FASE 3', 'FASE 4'],
  hud = {},
  localFrame = 0,
  durationInFrames = 60,
  prevProgress = 0,
}) => {
  const { fps } = useVideoConfig();
  const targetProgress = typeof hud.progress === 'number' ? hud.progress : 25;
  const currentProgress = interpolate(
    localFrame,
    [0, Math.max(1, durationInFrames - 1)],
    [prevProgress, targetProgress],
    { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' }
  );

  const milestoneIndex = typeof hud.milestoneIndex === 'number' ? hud.milestoneIndex : 0;
  const activeMilestone = milestones[milestoneIndex] || milestones[0] || '';
  const metrics = Array.isArray(hud.metrics) ? hud.metrics : [];

  const maxSeverity = metrics.some((m) => m.level === 'danger')
    ? 'danger'
    : metrics.some((m) => m.level === 'warn')
      ? 'warn'
      : 'ok';
  const accent = LEVEL_COLORS[maxSeverity];

  const badgePop = spring({
    fps,
    frame: localFrame,
    config: { damping: 14, stiffness: 220, mass: 0.65 },
  });

  const recBlink = (Math.floor(localFrame / 10) % 2) === 0 ? 1 : 0.35;
  const dangerPulse = maxSeverity === 'danger' ? 1 + 0.03 * Math.max(0, Math.sin(localFrame * 0.45)) : 1;

  const barGradient =
    maxSeverity === 'danger'
      ? 'linear-gradient(90deg, #38BDF8 0%, #FACC15 48%, #EF4444 100%)'
      : maxSeverity === 'warn'
        ? 'linear-gradient(90deg, #38BDF8 0%, #FACC15 100%)'
        : 'linear-gradient(90deg, #0EA5E9 0%, #38BDF8 100%)';

  return (
    <div
      style={{
        position: 'absolute',
        top: 64,
        left: 36,
        right: 168,
        zIndex: 50,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 14,
      }}
    >
      {/* Row 1: Channel simulation tag + Active timestamp pill */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            background: 'rgba(15, 23, 42, 0.94)',
            border: `4px solid ${INK}`,
            borderRadius: 999,
            padding: '8px 20px',
            boxShadow: '0 6px 0 rgba(0,0,0,0.4)',
          }}
        >
          <span
            style={{
              width: 14,
              height: 14,
              borderRadius: '50%',
              background: maxSeverity === 'danger' ? '#EF4444' : '#38BDF8',
              opacity: recBlink,
              boxShadow: `0 0 12px ${accent.border}`,
            }}
          />
          <span
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 23,
              letterSpacing: 1.2,
              color: '#FFFFFF',
            }}
          >
            SIMULACIÓN EN VIVO
          </span>
        </div>

        <div
          style={{
            background: accent.bg,
            border: `5px solid ${accent.border}`,
            borderRadius: 16,
            padding: '6px 20px',
            fontFamily: MONO,
            fontWeight: 900,
            fontSize: 34,
            color: accent.text,
            boxShadow: `0 0 22px ${accent.glow}, 0 6px 0 rgba(0,0,0,0.45)`,
            transform: `scale(${dangerPulse})`,
          }}
        >
          {activeMilestone}
        </div>
      </div>

      {/* Row 2: Chronological Temporal Progress Bar */}
      <div
        style={{
          background: 'rgba(10, 16, 30, 0.92)',
          border: `5px solid ${INK}`,
          borderRadius: 20,
          padding: '12px 18px 14px',
          boxShadow: '0 8px 0 rgba(0,0,0,0.42)',
        }}
      >
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginBottom: 8,
            gap: 6,
          }}
        >
          {milestones.map((m, idx) => {
            const reached = idx <= milestoneIndex;
            const isCurrent = idx === milestoneIndex;
            return (
              <span
                key={idx}
                style={{
                  fontFamily: FONT,
                  fontWeight: 900,
                  fontSize: 22,
                  color: isCurrent ? accent.text : reached ? '#E2E8F0' : '#64748B',
                  textShadow: isCurrent ? `0 0 10px ${accent.glow}` : 'none',
                  whiteSpace: 'nowrap',
                }}
              >
                {m}
              </span>
            );
          })}
        </div>
        <div
          style={{
            height: 18,
            borderRadius: 999,
            background: '#1E293B',
            border: `3px solid ${INK}`,
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              width: `${Math.max(4, Math.min(100, currentProgress))}%`,
              height: '100%',
              background: barGradient,
              borderRadius: 999,
            }}
          />
        </div>
      </div>

      {/* Row 3: Live Physical / Scientific Telemetry Tags */}
      {metrics.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 12,
            transform: `scale(${interpolate(badgePop, [0, 1], [0.88, 1])})`,
            transformOrigin: 'left top',
          }}
        >
          {metrics.map((metric, idx) => {
            const st = LEVEL_COLORS[metric.level] || LEVEL_COLORS.ok;
            return (
              <div
                key={idx}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 10,
                  background: st.bg,
                  border: `4px solid ${st.border}`,
                  borderRadius: 14,
                  padding: '8px 18px',
                  boxShadow: `0 0 18px ${st.glow}, 0 6px 0 rgba(0,0,0,0.4)`,
                }}
              >
                <span
                  style={{
                    fontFamily: FONT,
                    fontWeight: 800,
                    fontSize: 22,
                    color: '#CBD5E1',
                    letterSpacing: 0.8,
                  }}
                >
                  {metric.label}:
                </span>
                <span
                  style={{
                    fontFamily: MONO,
                    fontWeight: 900,
                    fontSize: 28,
                    color: st.text,
                  }}
                >
                  {metric.value}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
