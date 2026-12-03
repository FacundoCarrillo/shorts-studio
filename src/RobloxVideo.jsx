import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import timeline from './data/timeline.json';
import { DroneCameraRig } from './components/DroneCameraRig';
import { RobloxWorld3D } from './components/RobloxWorld3D';
import { RobloxAvatar3D } from './components/RobloxAvatar3D';
import { OneWordSubtitles } from './components/OneWordSubtitles';

const FONT = "'Montserrat', 'Segoe UI Black', 'Arial Black', Impact, sans-serif";
const MONO = "'Consolas', 'Courier New', monospace";

const LEVEL_STYLES = {
  ok: { border: '#38BDF8', text: '#38BDF8', bg: 'rgba(15, 23, 42, 0.90)' },
  warn: { border: '#FACC15', text: '#FACC15', bg: 'rgba(28, 22, 10, 0.92)' },
  danger: { border: '#EF4444', text: '#FCA5A5', bg: 'rgba(48, 10, 14, 0.94)' },
};

/**
 * Deterministic 3D Camera Controller driven purely by Remotion's localFrame.
 * Supports smooth orbital pans, dramatic face zooms, low-angle shots, and 3D danger shake.
 */
const RobloxCameraRig = ({
  cameraType = 'wide',
  localFrame = 0,
  durationInFrames = 60,
  focusPos = [0, 3.2, 0],
}) => {
  const { camera } = useThree();
  const t = Math.min(1, Math.max(0, localFrame / Math.max(1, durationInFrames - 1)));

  let camX = 0;
  let camY = 4.6;
  let camZ = 12.2;
  let lookX = focusPos[0];
  let lookY = 3.1;
  let lookZ = focusPos[2];
  let rollZ = 0;

  if (cameraType === 'closeup') {
    // Dramatic zoom into protagonist's yellow Roblox face
    const angle = interpolate(t, [0, 1], [-0.14, 0.12]);
    const dist = interpolate(t, [0, 1], [10.4, 8.6]);
    camX = focusPos[0] + Math.sin(angle) * dist;
    camZ = focusPos[2] + Math.cos(angle) * dist;
    camY = interpolate(t, [0, 1], [4.55, 4.35]);
    lookY = 3.9;
  } else if (cameraType === 'dramatic-zoom' || cameraType === 'crash-zoom-in') {
    const fast = Math.min(1, localFrame / 10);
    const dist = interpolate(fast, [0, 1], [12.4, 8.2]);
    camX = focusPos[0] + Math.sin(t * 0.25) * 0.7;
    camZ = focusPos[2] + dist;
    camY = 4.35;
    lookY = 3.95;
    rollZ = Math.sin(fast * Math.PI) * 0.035;
  } else if (cameraType === 'camera-shake') {
    const dist = interpolate(t, [0, 1], [12.8, 10.8]);
    const sx = Math.sin(localFrame * 1.9) * 0.34 + Math.cos(localFrame * 3.1) * 0.14;
    const sy = Math.cos(localFrame * 2.3) * 0.24;
    camX = sx;
    camY = 4.5 + sy;
    camZ = dist;
    lookX = sx * 0.2;
    lookY = 3.4 + sy * 0.15;
    rollZ = Math.sin(localFrame * 1.7) * 0.04;
  } else if (cameraType === 'pan-right' || cameraType === 'orbit-right') {
    const angle = interpolate(t, [0, 1], [0.34, -0.26]);
    const dist = 14.8;
    camX = Math.sin(angle) * dist;
    camZ = Math.cos(angle) * dist;
    camY = 4.8;
    lookX = 0;
    lookY = 3.2;
  } else if (cameraType === 'pan-left' || cameraType === 'orbit-left') {
    const angle = interpolate(t, [0, 1], [-0.34, 0.26]);
    const dist = 14.8;
    camX = Math.sin(angle) * dist;
    camZ = Math.cos(angle) * dist;
    camY = 4.8;
    lookX = 0;
    lookY = 3.2;
  } else if (cameraType === 'low-angle') {
    const angle = interpolate(t, [0, 1], [-0.18, 0.18]);
    const dist = 13.4;
    camX = Math.sin(angle) * dist;
    camZ = Math.cos(angle) * dist;
    camY = 2.15;
    lookX = 0;
    lookY = 3.6;
  } else {
    // 'wide' default: showcases BOTH avatars + rich 3D Roblox world cleanly in 9:16 portrait
    const angle = interpolate(t, [0, 1], [-0.24, 0.20]);
    const dist = interpolate(t, [0, 1], [16.4, 14.6]);
    camX = Math.sin(angle) * dist;
    camZ = Math.cos(angle) * dist;
    camY = 5.15;
    lookX = 0;
    lookY = 3.25;
  }

  useLayoutEffect(() => {
    camera.position.set(camX, camY, camZ);
    camera.lookAt(lookX, lookY, lookZ);
    camera.rotation.z += rollZ;
    camera.updateProjectionMatrix();
  }, [camera, camX, camY, camZ, lookX, lookY, lookZ, rollZ]);

  return null;
};

/**
 * Floating Roblox-style white speech bubble positioned above the speaking avatar.
 */
const RobloxChatBubble = ({ bubble, localFrame = 0 }) => {
  const { fps } = useVideoConfig();
  if (!bubble || !bubble.text) return null;

  const pop = spring({
    fps,
    frame: Math.max(0, localFrame - 2),
    config: { damping: 13, stiffness: 280, mass: 0.6 },
  });

  const align = bubble.align || 'center';
  // Respect >= 160px YouTube Shorts right safe zone
  const leftStyle = align === 'left' ? '30%' : align === 'right' ? '56%' : '44%';
  const topPx = bubble.topPx || 355;
  const floatY = Math.sin(localFrame * 0.18) * 6;
  const isDanger = Boolean(bubble.danger);

  return (
    <div
      style={{
        position: 'absolute',
        left: leftStyle,
        top: topPx,
        transform: `translate(-50%, ${floatY}px) scale(${interpolate(pop, [0, 1], [0.45, 1])})`,
        transformOrigin: 'center bottom',
        zIndex: 48,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      }}
    >
      <div
        style={{
          background: isDanger ? '#FEF2F2' : '#FFFFFF',
          border: isDanger ? '5px solid #DC2626' : '4px solid #CBD5E1',
          borderRadius: 24,
          padding: '14px 28px',
          maxWidth: 680,
          boxShadow: '0 10px 24px rgba(0,0,0,0.38)',
          fontFamily: "'Segoe UI', 'Montserrat', Arial, sans-serif",
          fontWeight: 900,
          fontSize: 38,
          lineHeight: 1.15,
          color: isDanger ? '#991B1B' : '#111827',
          textAlign: 'center',
          letterSpacing: 0.3,
        }}
      >
        {bubble.speaker && (
          <div
            style={{
              fontSize: 21,
              fontWeight: 800,
              color: isDanger ? '#DC2626' : '#2563EB',
              marginBottom: 4,
              letterSpacing: 0.6,
            }}
          >
            {bubble.speaker}
          </div>
        )}
        {bubble.text}
      </div>
      {/* Classic Roblox Chat Bubble Speech Pointer Triangle */}
      <div
        style={{
          width: 0,
          height: 0,
          borderLeft: '18px solid transparent',
          borderRight: '18px solid transparent',
          borderTop: `22px solid ${isDanger ? '#DC2626' : '#FFFFFF'}`,
          marginTop: -2,
          filter: 'drop-shadow(0 4px 4px rgba(0,0,0,0.28))',
        }}
      />
    </div>
  );
};

/**
 * Roblox-styled Topbar Banner + Live Simulation Progress & Telemetry HUD.
 */
const RobloxTopBannerHUD = ({
  worldRule = '',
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
  const accent = LEVEL_STYLES[maxSeverity];

  const badgePop = spring({
    fps,
    frame: localFrame,
    config: { damping: 14, stiffness: 220, mass: 0.65 },
  });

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
        top: 56,
        left: 34,
        right: 168,
        zIndex: 55,
        pointerEvents: 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 12,
      }}
    >
      {/* Row 1: Classic Roblox Topbar Pill (Tilted Roblox Icon + Rule Banner + Milestone) */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
          background: 'rgba(17, 24, 39, 0.88)',
          border: '3px solid rgba(255,255,255,0.22)',
          borderRadius: 20,
          padding: '10px 18px',
          boxShadow: '0 8px 20px rgba(0,0,0,0.45)',
        }}
      >
        {/* Tilted classic blocky Roblox icon */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, minWidth: 0, flex: 1 }}>
          <div
            style={{
              width: 44,
              height: 44,
              flexShrink: 0,
              borderRadius: 10,
              background: '#FFFFFF',
              transform: 'rotate(14deg)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 4px 0 rgba(0,0,0,0.35)',
            }}
          >
            <div style={{ width: 14, height: 14, background: '#111827', borderRadius: 2 }} />
          </div>
          <div
            style={{
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 25,
              color: '#F8FAFC',
              letterSpacing: 0.6,
              lineHeight: 1.12,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {worldRule || 'SIMULACIÓN 3D · ¿QUÉ PASARÍA SI...?'}
          </div>
        </div>

        {/* Active Milestone Pill */}
        <div
          style={{
            flexShrink: 0,
            background: accent.bg,
            border: `4px solid ${accent.border}`,
            borderRadius: 14,
            padding: '5px 16px',
            fontFamily: MONO,
            fontWeight: 900,
            fontSize: 30,
            color: accent.text,
          }}
        >
          {activeMilestone}
        </div>
      </div>

      {/* Row 2: Chronological Temporal Progress Bar */}
      <div
        style={{
          background: 'rgba(15, 23, 42, 0.88)',
          border: '3px solid rgba(255,255,255,0.18)',
          borderRadius: 16,
          padding: '10px 16px 12px',
          boxShadow: '0 6px 14px rgba(0,0,0,0.38)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 7 }}>
          {milestones.map((m, idx) => (
            <span
              key={idx}
              style={{
                fontFamily: FONT,
                fontWeight: 900,
                fontSize: 20,
                color: idx === milestoneIndex ? accent.text : idx < milestoneIndex ? '#E2E8F0' : '#64748B',
              }}
            >
              {m}
            </span>
          ))}
        </div>
        <div
          style={{
            height: 15,
            borderRadius: 999,
            background: '#1E293B',
            overflow: 'hidden',
            border: '2px solid #0F172A',
          }}
        >
          <div
            style={{
              width: `${Math.max(5, Math.min(100, currentProgress))}%`,
              height: '100%',
              background: barGradient,
              borderRadius: 999,
            }}
          />
        </div>
      </div>

      {/* Row 3: Live Telemetry Badges */}
      {metrics.length > 0 && (
        <div
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            gap: 10,
            transform: `scale(${interpolate(badgePop, [0, 1], [0.88, 1])})`,
            transformOrigin: 'left top',
          }}
        >
          {metrics.map((metric, idx) => {
            const st = LEVEL_STYLES[metric.level] || LEVEL_STYLES.ok;
            return (
              <div
                key={idx}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 8,
                  background: st.bg,
                  border: `3.5px solid ${st.border}`,
                  borderRadius: 12,
                  padding: '6px 15px',
                  boxShadow: '0 5px 12px rgba(0,0,0,0.36)',
                }}
              >
                <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 20, color: '#CBD5E1' }}>
                  {metric.label}:
                </span>
                <span style={{ fontFamily: MONO, fontWeight: 900, fontSize: 25, color: st.text }}>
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

const RobloxSceneBlock = ({ scene, prevProgress, worldRule, milestones }) => {
  const localFrame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const durationInFrames = Math.max(1, scene.endFrame - scene.startFrame);

  const actors = Array.isArray(scene.actors) && scene.actors.length > 0
    ? scene.actors
    : [{ position: [0, 0, 0], emotion: 'normal', action: 'idle', torsoColor: '#2563EB', legColor: '#16A34A', accessory: 'cap' }];

  const focusActor = actors[0];
  const focusPos = focusActor.position || [0, 0, 0];
  const isDanger = scene.mood === 'twist';

  return (
    <AbsoluteFill style={{ overflow: 'hidden', background: '#0F172A' }}>
      {/* Real 3D WebGL Blocky Roblox World & Avatars with Universal Cinematic Drone Camera */}
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{ fov: 44, near: 0.1, far: 140, position: [0, 4.8, 12.2] }}
      >
        <DroneCameraRig
          preset={scene.cameraPreset || scene.camera || 'orbit-dron'}
          focusPos={[focusPos[0] * 0.35, 3.1, focusPos[2]]}
          distScale={1.0}
          localFrame={localFrame}
          globalFrame={scene.startFrame + localFrame}
          durationInFrames={durationInFrames}
          shakeIntensity={scene.camera === 'camera-shake' ? 0.38 : isDanger ? 0.1 : 0}
          floatAmplitude={0.08}
        />

        <RobloxWorld3D
          env={scene.env || 'roblox-city'}
          mood={scene.mood || 'curious'}
          localFrame={localFrame}
          episodeNumber={timeline.episodeNumber || 1}
          worldRule={scene.worldRule || worldRule}
          metrics={(scene.hud && scene.hud.metrics) || []}
          worldProp={scene.prop || 'blackhole'}
        />

        {actors.map((actor, idx) => (
          <RobloxAvatar3D
            key={`${scene.id}-avatar-${idx}`}
            actorIndex={idx}
            position={actor.position || [idx === 0 ? 0 : 2.4, 0, 0]}
            rotationY={typeof actor.rotationY === 'number' ? actor.rotationY : 0}
            scale={actor.scale || 1.0}
            emotion={actor.emotion || 'normal'}
            action={actor.action || 'idle'}
            headColor={actor.headColor || '#FACC15'}
            torsoColor={actor.torsoColor || '#2563EB'}
            armColor={actor.armColor || null}
            legColor={actor.legColor || '#16A34A'}
            accessory={actor.accessory || 'none'}
            turnToCamera={actor.turnToCamera !== false}
            episodeNumber={timeline.episodeNumber || 1}
            autoRotateSkin={idx === 0 && (actor.role === 'roblox_hero' || !actor.role)}
          />
        ))}
      </ThreeCanvas>

      {/* Danger Crimson Edge Vignette on Climax/Twist */}
      {isDanger && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'radial-gradient(ellipse at center, rgba(0,0,0,0) 48%, rgba(185, 28, 28, 0.42) 100%)',
            pointerEvents: 'none',
            zIndex: 35,
          }}
        />
      )}

      {/* Floating White Roblox Chat Bubble */}
      <RobloxChatBubble bubble={scene.chatBubble} localFrame={localFrame} />

      {/* Top Roblox UI Banner + Live Simulation Telemetry */}
      <RobloxTopBannerHUD
        worldRule={scene.worldRule || worldRule}
        milestones={milestones}
        hud={scene.hud}
        localFrame={localFrame}
        durationInFrames={durationInFrames}
        prevProgress={prevProgress}
      />
    </AbsoluteFill>
  );
};

/**
 * Exclusive 3D Roblox Video Composition for --channel=qps (visualTheme === 'roblox').
 * NEVER imports or renders Character25D.jsx or Stage25D.jsx.
 */
export const RobloxVideo = () => {
  const milestones = (timeline.simulation && timeline.simulation.milestones) || ['FASE 1', 'FASE 2', 'FASE 3', 'FASE 4'];
  const worldRule = timeline.worldRule || timeline.storyTitle || '¿QUÉ PASARÍA SI...?';

  return (
    <AbsoluteFill style={{ backgroundColor: '#0F172A' }}>
      <Audio src={staticFile('audio/master-mix.wav')} />

      {timeline.scenes.map((scene, idx) => {
        const duration = Math.max(1, scene.endFrame - scene.startFrame);
        const prevHud = idx > 0 ? timeline.scenes[idx - 1].hud : null;
        const prevProgress = prevHud && typeof prevHud.progress === 'number' ? prevHud.progress : 0;

        return (
          <Sequence key={scene.id} from={scene.startFrame} durationInFrames={duration}>
            <RobloxSceneBlock
              scene={scene}
              prevProgress={prevProgress}
              worldRule={worldRule}
              milestones={milestones}
            />
          </Sequence>
        );
      })}

      {/* 1-2 Word Highlighted Subtitles in lower third */}
      <OneWordSubtitles />
    </AbsoluteFill>
  );
};
