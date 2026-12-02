import React from 'react';
import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import timeline from '../data/timeline.json';

const FONT_FAMILY = "'Montserrat', 'Segoe UI Black', 'Arial Black', Impact, sans-serif";

/**
 * Renders strictly 1 word on screen at a time using timeline.wordTimestamps,
 * centered in the lower third, extra-bold white sans-serif with thick black border & spring pop-in.
 */
export const OneWordSubtitles = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const words = timeline.wordTimestamps || [];
  const active = words.find((w) => frame >= w.startFrame && frame < w.endFrame);
  if (!active) return null;

  const localFrame = Math.max(0, frame - active.startFrame);
  const pop = spring({
    fps,
    frame: localFrame,
    config: {
      damping: 14,
      stiffness: 320,
      mass: 0.55,
    },
  });

  const scale = interpolate(pop, [0, 1], [0.76, 1.0]);
  const cleanWord = String(active.word).trim().toUpperCase();

  return (
    <div
      style={{
        position: 'absolute',
        left: 48,
        right: 48,
        bottom: 295,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 80,
      }}
    >
      <span
        style={{
          display: 'inline-block',
          fontFamily: FONT_FAMILY,
          fontWeight: 900,
          fontSize: cleanWord.length > 11 ? 78 : 92,
          lineHeight: 1.05,
          letterSpacing: 1.5,
          textAlign: 'center',
          color: '#FFFFFF',
          WebkitTextStroke: '12px #000000',
          paintOrder: 'stroke fill',
          textShadow: '0 6px 0 #000000, 0 12px 24px rgba(0, 0, 0, 0.55)',
          transform: `scale(${scale})`,
          whiteSpace: 'nowrap',
        }}
      >
        {cleanWord}
      </span>
    </div>
  );
};
