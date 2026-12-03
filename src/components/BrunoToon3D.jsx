import React, { useMemo } from 'react';
import * as THREE from 'three';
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
import timeline from '../data/timeline.json';
import { DroneCameraRig } from './DroneCameraRig';
import { BillboardCharacter } from './BillboardCharacter';
import { OneWordSubtitles } from './OneWordSubtitles';
import { ChoiceOverlay } from './ChoiceOverlay';

const FONT = "'Montserrat', 'Segoe UI Black', 'Arial Black', Impact, sans-serif";
const INK = '#0A0D14';

// Shared 3-tone Cel-Shaded Toon Gradient Map (100% swangle-safe nearest-filtered DataTexture)
let cachedToonGradient = null;
function getToonGradientMap() {
  if (cachedToonGradient) return cachedToonGradient;
  const colors = new Uint8Array([82, 82, 82, 255, 170, 170, 170, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(colors, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedToonGradient = tex;
  return tex;
}

/**
 * Cel-shaded 3D Box with crisp inverted-hull black ink outline (works reliably in swangle WebGL).
 */
const ToonBox = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  args = [1, 1, 1],
  color = '#334155',
  emissive = '#000000',
  emissiveIntensity = 0,
  outline = 0.06,
}) => {
  const grad = useMemo(() => getToonGradientMap(), []);
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={args} />
        <meshToonMaterial
          color={color}
          gradientMap={grad}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {outline > 0 && (
        <mesh>
          <boxGeometry args={[args[0] + outline * 2, args[1] + outline * 2, args[2] + outline * 2]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      )}
    </group>
  );
};

/**
 * Cel-shaded 3D Cylinder with crisp black ink outline.
 */
const ToonCylinder = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  args = [0.5, 0.5, 1, 16],
  color = '#334155',
  emissive = '#000000',
  emissiveIntensity = 0,
  outline = 0.05,
}) => {
  const grad = useMemo(() => getToonGradientMap(), []);
  return (
    <group position={position} rotation={rotation}>
      <mesh castShadow receiveShadow>
        <cylinderGeometry args={args} />
        <meshToonMaterial
          color={color}
          gradientMap={grad}
          emissive={emissive}
          emissiveIntensity={emissiveIntensity}
        />
      </mesh>
      {outline > 0 && (
        <mesh>
          <cylinderGeometry args={[args[0] + outline, args[1] + outline, args[2] + outline * 2, args[3] || 16]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      )}
    </group>
  );
};

/**
 * Cel-Shaded 3D Toon Environments for Bruno vs. Reglas de Supervivencia.
 * Includes foreground parallax pillars, doorframes, and monitor bezels near the camera z.
 */
const ToonWorld3D = ({ env = 'office', mood = 'tension', prop = null, localFrame = 0 }) => {
  const isTwist = mood === 'twist';
  const flicker = prop === 'lights_flicker' ? ((Math.floor(localFrame / 4) % 3) === 0 ? 0.45 : 1.0) : 1.0;
  const phoneRingShake = prop && String(prop).includes('red_phone') ? Math.sin(localFrame * 1.8) * 0.12 : 0;
  const doorShake = prop && String(prop).includes('knock') ? Math.sin(localFrame * 2.2) * 0.1 : 0;

  const bgColor =
    env === 'street-night' || env === 'gas-station' || env === 'car-interior'
      ? (isTwist ? '#1B0B14' : '#0B132B')
      : env === 'apartment-hallway'
        ? (isTwist ? '#260A12' : '#161B2E')
        : env === 'police-station'
          ? '#111827'
          : isTwist
            ? '#240B14'
            : '#101828';

  return (
    <group>
      <color attach="background" args={[bgColor]} />
      <fog attach="fog" args={[bgColor, 16, 48]} />

      {/* Dramatic Toon 3-Point Lighting */}
      <hemisphereLight args={[isTwist ? '#FCA5A5' : '#93C5FD', '#0F172A', 0.9 * flicker]} />
      <ambientLight intensity={0.45 * flicker} />
      <directionalLight
        position={[8, 16, 12]}
        intensity={1.55 * flicker}
        color={isTwist ? '#FECACA' : '#E0F2FE'}
        castShadow
      />
      <directionalLight
        position={[-10, 8, -8]}
        intensity={0.75}
        color={isTwist ? '#EF4444' : '#38BDF8'}
      />

      {/* ==================== 1. OFFICE (PUESTO DE VIGILANCIA) ==================== */}
      {(env === 'office' || env === 'ministry_office' || env === 'bedroom') && (
        <group>
          {/* Checkered/Slate Security Floor */}
          <ToonBox position={[0, -0.25, 0]} args={[24, 0.5, 24]} color="#1E293B" outline={0} />
          {/* Back Wall + Side Walls */}
          <ToonBox position={[0, 5.5, -5.8]} args={[20, 11, 0.6]} color="#283548" outline={0.04} />
          <ToonBox position={[-7.5, 5.5, 0]} args={[0.6, 11, 18]} color="#1E293B" outline={0.04} />
          <ToonBox position={[7.5, 5.5, 0]} args={[0.6, 11, 18]} color="#1E293B" outline={0.04} />

          {/* Heavy Steel Security Door (right back wall — shakes on knock!) */}
          <group position={[4.6, 3.2, -5.3 + doorShake]}>
            <ToonBox position={[0, 0, 0]} args={[3.1, 6.4, 0.35]} color="#475569" outline={0.07} />
            <ToonBox position={[0, 1.3, 0.22]} args={[1.6, 1.2, 0.12]} color="#0F172A" emissive={isTwist ? '#DC2626' : '#1E3A8A'} emissiveIntensity={0.7} outline={0.04} />
            {/* Golden Handle / Keyhole */}
            <ToonBox position={[-1.0, -0.1, 0.28]} args={[0.45, 0.18, 0.22]} color="#FACC15" emissive="#CA8A04" emissiveIntensity={0.5} outline={0.03} />
          </group>

          {/* Security Desk */}
          <ToonBox position={[-1.0, 1.3, -2.5]} args={[6.8, 2.2, 2.2]} color="#475569" outline={0.07} />
          <ToonBox position={[-1.0, 2.48, -2.5]} args={[7.2, 0.26, 2.5]} color="#64748B" outline={0.06} />

          {/* 3 Glowing CCTV Monitors */}
          {[-3.0, -1.0, 1.0].map((mx, idx) => (
            <group key={idx} position={[mx, 3.55, -2.8]} rotation={[0, idx === 0 ? 0.18 : idx === 2 ? -0.18 : 0, 0]}>
              <ToonBox position={[0, 0, 0]} args={[1.75, 1.35, 0.35]} color="#0F172A" outline={0.06} />
              <ToonBox
                position={[0, 0, 0.2]}
                args={[1.48, 1.08, 0.06]}
                color={isTwist && idx === 1 ? '#EF4444' : '#38BDF8'}
                emissive={isTwist && idx === 1 ? '#DC2626' : '#0284C7'}
                emissiveIntensity={0.85}
                outline={0}
              />
            </group>
          ))}

          {/* ICONIC RED PHONE ON DESK (vibrates when ringing!) */}
          <group position={[1.7 + phoneRingShake, 2.85, -1.8]} rotation={[0, 0, phoneRingShake * 1.4]}>
            <ToonBox position={[0, 0, 0]} args={[0.85, 0.45, 0.72]} color="#DC2626" emissive="#991B1B" emissiveIntensity={0.45} outline={0.05} />
            <ToonBox position={[0, 0.34, 0]} args={[1.05, 0.22, 0.3]} color="#EF4444" emissive="#DC2626" emissiveIntensity={0.5} outline={0.05} />
          </group>

          {/* Overhead Hanging Industrial Lamp */}
          <ToonCylinder position={[0, 8.8, -1.5]} args={[0.12, 0.12, 2.2, 10]} color="#334155" outline={0.03} />
          <ToonCylinder position={[0, 7.5, -1.5]} args={[0.4, 1.4, 0.8, 16]} color="#475569" emissive={isTwist ? '#EF4444' : '#FEF08A'} emissiveIntensity={0.6} outline={0.05} />

          {/* FOREGROUND PARALLAX ELEMENTS (pillars, monitor bezel, ceiling beam near camera z) */}
          <ToonBox position={[-5.1, 4.5, 4.6]} args={[0.75, 9.2, 0.75]} color="#0F172A" outline={0.06} />
          <ToonBox position={[5.1, 4.5, 4.6]} args={[0.75, 9.2, 0.75]} color="#0F172A" outline={0.06} />
          <ToonBox position={[0, 8.2, 4.6]} args={[11.2, 0.55, 0.7]} color="#1E293B" outline={0.05} />
          {/* Foreground corner security monitor bezel for rich 3D depth */}
          <group position={[-3.6, 1.45, 5.2]} rotation={[0, 0.35, 0]}>
            <ToonBox position={[0, 0, 0]} args={[1.6, 1.2, 0.35]} color="#0F172A" outline={0.06} />
            <ToonBox position={[0, 0, -0.18]} args={[1.3, 0.9, 0.06]} color={isTwist ? '#EF4444' : '#0284C7'} emissive={isTwist ? '#DC2626' : '#0EA5E9'} emissiveIntensity={0.75} outline={0} />
          </group>
        </group>
      )}

      {/* ==================== 2. APARTMENT HALLWAY (PASILLO NOCTURNO) ==================== */}
      {env === 'apartment-hallway' && (
        <group>
          {/* Dark Wood Floor + Iconic Crimson Carpet Runner */}
          <ToonBox position={[0, -0.25, -10]} args={[10, 0.5, 48]} color="#1E293B" outline={0} />
          <ToonBox position={[0, 0.04, -10]} args={[4.4, 0.08, 48]} color="#991B1B" outline={0.04} />
          {/* Left & Right Corridor Walls */}
          <ToonBox position={[-4.8, 5.2, -10]} args={[0.6, 10.4, 48]} color="#334155" outline={0.04} />
          <ToonBox position={[4.8, 5.2, -10]} args={[0.6, 10.4, 48]} color="#334155" outline={0.04} />
          <ToonBox position={[0, 10.2, -10]} args={[10.2, 0.6, 48]} color="#0F172A" outline={0} />

          {/* FOREGROUND & MIDGROUND DOORFRAME ARCHES + PILLARS for dramatic fly-through parallax */}
          {[7.5, 3.2, -4.5, -12.5].map((az, idx) => (
            <group key={`arch-${idx}`} position={[0, 0, az]}>
              <ToonBox position={[-4.25, 4.6, 0]} args={[0.62, 9.2, 0.62]} color="#1E293B" outline={0.06} />
              <ToonBox position={[4.25, 4.6, 0]} args={[0.62, 9.2, 0.62]} color="#1E293B" outline={0.06} />
              <ToonBox position={[0, 8.9, 0]} args={[9.2, 0.65, 0.65]} color="#0F172A" outline={0.06} />
            </group>
          ))}

          {/* Numbered Apartment Doors receding along the hallway */}
          {[-2, -9, -16, -23].map((dz, idx) => (
            <group key={idx}>
              <ToonBox position={[-4.35, 3.0, dz]} args={[0.3, 6.0, 2.8]} color="#78350F" outline={0.07} />
              <ToonBox position={[4.35, 3.0, dz]} args={[0.3, 6.0, 2.8]} color="#78350F" outline={0.07} />
              {/* Ceiling Fluorescent Tube Lights */}
              <ToonBox
                position={[0, 9.75, dz]}
                args={[2.4, 0.25, 0.8]}
                color={isTwist ? '#FCA5A5' : '#FEF08A'}
                emissive={isTwist ? '#EF4444' : '#FACC15'}
                emissiveIntensity={idx % 2 === 0 ? 1.2 * flicker : 0.9}
                outline={0.04}
              />
            </group>
          ))}
        </group>
      )}

      {/* ==================== 3. STREET NIGHT / GAS STATION / CAR ==================== */}
      {(env === 'street-night' || env === 'house_front_street' || env === 'gas-station' || env === 'car-interior') && (
        <group>
          {/* Midnight Asphalt Street + Yellow Dashed Markings */}
          <ToonBox position={[0, -0.25, -10]} args={[42, 0.5, 56]} color="#1E293B" outline={0} />
          {[-22, -16, -10, -4, 2, 8].map((z) => (
            <ToonBox key={z} position={[0, 0.04, z]} args={[0.45, 0.06, 2.8]} color="#FACC15" emissive="#CA8A04" emissiveIntensity={0.35} outline={0.02} />
          ))}
          {/* Sidewalks */}
          <ToonBox position={[-7.5, 0.15, -10]} args={[6, 0.35, 56]} color="#475569" outline={0.04} />
          <ToonBox position={[7.5, 0.15, -10]} args={[6, 0.35, 56]} color="#475569" outline={0.04} />

          {/* Stylized Toon Buildings with Glowing Windows */}
          {[
            [-11, 8, -8, '#1E3A8A'],
            [11, 9, -9, '#312E81'],
            [-11, 10, -20, '#1E293B'],
            [11, 7.5, -20, '#334155'],
          ].map(([bx, bh, bz, col], idx) => (
            <group key={idx} position={[bx, 0, bz]}>
              <ToonBox position={[0, bh / 2, 0]} args={[6.5, bh, 7.5]} color={col} outline={0.09} />
              <ToonBox position={[bx < 0 ? 3.35 : -3.35, bh * 0.55, 0]} args={[0.14, 1.8, 1.8]} color="#FEF08A" emissive="#FACC15" emissiveIntensity={0.9} outline={0.03} />
            </group>
          ))}

          {/* Streetlamps with Glowing Lantern Bulbs */}
          {[-5.2, 5.2].map((lx) => (
            <group key={lx} position={[lx, 0, -4.5]}>
              <ToonCylinder position={[0, 4.2, 0]} args={[0.16, 0.22, 8.4, 10]} color="#334155" outline={0.04} />
              <ToonBox position={[lx < 0 ? 0.9 : -0.9, 8.2, 0]} args={[2.0, 0.26, 0.28]} color="#334155" outline={0.04} />
              <ToonBox
                position={[lx < 0 ? 1.7 : -1.7, 7.85, 0]}
                args={[0.7, 0.45, 0.7]}
                color={isTwist ? '#EF4444' : '#FEF08A'}
                emissive={isTwist ? '#DC2626' : '#FACC15'}
                emissiveIntensity={1.6}
                outline={0.04}
              />
            </group>
          ))}
          {/* Foreground Parallax Streetlamp Post & Utility Pole near camera z */}
          <group position={[-4.4, 0, 5.4]}>
            <ToonCylinder position={[0, 4.4, 0]} args={[0.18, 0.24, 8.8, 10]} color="#0F172A" outline={0.04} />
            <ToonBox position={[0.9, 8.4, 0]} args={[1.9, 0.26, 0.28]} color="#0F172A" outline={0.04} />
          </group>
          <group position={[4.6, 0, 4.6]}>
            <ToonCylinder position={[0, 4.4, 0]} args={[0.18, 0.24, 8.8, 10]} color="#0F172A" outline={0.04} />
          </group>
        </group>
      )}
      {(env === 'police-station' || env === 'subway-station' || env === 'supermarket') && (
        <group>
          <ToonBox position={[0, -0.25, -6]} args={[24, 0.5, 36]} color={env === 'supermarket' ? '#CBD5E1' : '#1E293B'} outline={0} />
          <ToonBox position={[0, 5.5, -10]} args={[22, 11, 0.6]} color={env === 'police-station' ? '#1E3A5F' : '#334155'} outline={0.05} />
          <ToonBox position={[-7.5, 5.5, -4]} args={[0.6, 11, 28]} color="#1E293B" outline={0.05} />
          <ToonBox position={[7.5, 5.5, -4]} args={[0.6, 11, 28]} color="#1E293B" outline={0.05} />

          {/* Police siren glow / Subway yellow line / Supermarket colorful shelves */}
          {env === 'police-station' && (
            <>
              <ToonBox position={[-2.2, 8.2, -9.4]} args={[2.2, 0.7, 0.6]} color="#EF4444" emissive="#DC2626" emissiveIntensity={1.6} outline={0.05} />
              <ToonBox position={[2.2, 8.2, -9.4]} args={[2.2, 0.7, 0.6]} color="#3B82F6" emissive="#2563EB" emissiveIntensity={1.6} outline={0.05} />
              <ToonBox position={[0, 1.3, -3.6]} args={[8.5, 2.6, 2.0]} color="#475569" outline={0.07} />
            </>
          )}
          {env === 'subway-station' && (
            <>
              <ToonBox position={[-2.4, 0.06, -6]} args={[0.65, 0.08, 34]} color="#FACC15" emissive="#CA8A04" emissiveIntensity={0.5} outline={0.03} />
              {[-2, -8, -14].map((z) => (
                <ToonCylinder key={z} position={[3.6, 4.5, z]} args={[0.45, 0.45, 9, 12]} color="#475569" outline={0.05} />
              ))}
            </>
          )}
          {env === 'supermarket' && (
            <>
              {[-4.8, 4.8].map((ax) => (
                <ToonBox key={ax} position={[ax, 2.8, -5]} args={[2.4, 5.6, 16]} color="#2563EB" outline={0.07} />
              ))}
              <ToonBox position={[0, 7.6, -9.4]} args={[4.4, 1.4, 0.4]} color="#22C55E" emissive="#16A34A" emissiveIntensity={1.4} outline={0.05} />
            </>
          )}
        </group>
      )}
    </group>
  );
};

/**
 * Parses starting clock ("02:05") into { startMinute, startSecond } and advances continuously frame-by-frame.
 */
function formatContinuousClock(baseClockStr, globalFrame, fps) {
  const m = String(baseClockStr || '02:05').match(/(\d{1,2}):(\d{2})/);
  const startMinute = m ? parseInt(m[1], 10) : 2;
  const startSecond = m ? parseInt(m[2], 10) : 5;
  const totalSeconds = startMinute * 60 + startSecond + Math.floor(Math.max(0, globalFrame) / Math.max(1, fps));
  const mm = String(Math.floor(totalSeconds / 60) % 60).padStart(2, '0');
  const ss = String(totalSeconds % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

/**
 * Bruno Survival HUD (respects >= 160px YouTube Shorts right safe zone).
 * Displays a continuous real-time clock ticking smoothly second by second throughout the episode.
 */
const SurvivalHud = ({ hud = {}, localFrame = 0, globalFrame = 0, baseClock = '02:05', hidden = false }) => {
  const { fps } = useVideoConfig();
  if (hidden) return null;
  const enter = spring({ fps, frame: localFrame, config: { damping: 14, stiffness: 200 } });
  const liveClock = hud.clock ? formatContinuousClock(baseClock, globalFrame, fps) : null;
  const dotPulse = Math.floor(globalFrame / Math.max(1, Math.round(fps / 2))) % 2 === 0;

  return (
    <div style={{ position: 'absolute', top: 76, left: 40, right: 168, zIndex: 45, pointerEvents: 'none' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        {timeline.seasonId && (
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.92)',
              border: `4px solid ${INK}`,
              borderRadius: 16,
              padding: '8px 20px',
              fontFamily: FONT,
              fontWeight: 900,
              fontSize: 28,
              color: '#FACC15',
              boxShadow: '0 7px 0 rgba(0,0,0,0.35)',
            }}
          >
            {timeline.seasonId} · EP. {timeline.episodeNumber || 1}
          </div>
        )}

        {liveClock && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              background: '#050811',
              border: `5px solid ${hud.clockAlert ? '#EF4444' : '#334155'}`,
              borderRadius: 18,
              padding: '6px 20px',
              fontFamily: "'Consolas', 'Courier New', monospace",
              fontWeight: 900,
              fontSize: 44,
              color: hud.clockAlert ? '#EF4444' : '#38BDF8',
              boxShadow: hud.clockAlert ? '0 0 26px rgba(239,68,68,0.65)' : '0 7px 0 rgba(0,0,0,0.35)',
            }}
          >
            <span
              style={{
                width: 14,
                height: 14,
                borderRadius: '50%',
                background: hud.clockAlert ? '#EF4444' : '#38BDF8',
                opacity: dotPulse ? 1 : 0.25,
                display: 'inline-block',
              }}
            />
            {liveClock}
          </div>
        )}
      </div>

      {hud.ruleNumber && hud.ruleText && (
        <div
          style={{
            marginTop: 18,
            maxWidth: 700,
            transform: `scale(${interpolate(enter, [0, 1], [0.8, 1])}) rotate(-1deg)`,
            transformOrigin: 'left top',
            background: '#FEF3C7',
            border: `6px solid ${INK}`,
            borderRadius: 20,
            padding: '14px 24px',
            boxShadow: '0 10px 0 rgba(0,0,0,0.38)',
          }}
        >
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 28, color: '#DC2626', letterSpacing: 1 }}>
            REGLA #{hud.ruleNumber}
          </div>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 34, lineHeight: 1.12, color: INK, marginTop: 4 }}>
            {hud.ruleText.toUpperCase()}
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Converts legacy 2D actor coordinates (x: 0..1080) cleanly into grounded 3D world coordinates.
 */
function mapActorTo3D(actor, idx, total) {
  if (Array.isArray(actor.position)) return actor.position;
  if (total === 1) return [0, 0, 0];
  const rawX = typeof actor.x === 'number' ? actor.x : idx === 0 ? 380 : 720;
  const x3d = ((rawX - 540) / 540) * 2.6;
  const z3d = actor.role === 'shadow' ? -2.2 : idx === 0 ? 0.3 : -0.5;
  return [x3d, 0, z3d];
}

const BrunoToonScene = ({ scene, choiceStartFrame = null, baseClock = '02:05' }) => {
  const rawLocalFrame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const durationInFrames = Math.max(1, scene.endFrame - scene.startFrame);

  const absFrame = scene.startFrame + rawLocalFrame;
  const isFrozenForChoice = choiceStartFrame !== null && absFrame >= choiceStartFrame;
  const localFrame = isFrozenForChoice
    ? Math.max(0, choiceStartFrame - scene.startFrame)
    : rawLocalFrame;

  const choiceLocalFrame = isFrozenForChoice ? Math.max(0, absFrame - choiceStartFrame) : 0;
  const choiceDuration = Math.max(1, (timeline.choice && timeline.choice.durationInFrames) || 96);

  // Allow explicitly empty actors: [] (e.g. empty night street!)
  const actors = Array.isArray(scene.actors)
    ? scene.actors
    : [{ role: 'bruno', emotion: 'shocked', action: 'idle' }];

  const focusPos = actors.length > 0 ? mapActorTo3D(actors[0], 0, actors.length) : [0, 0, -2];
  const basePreset = scene.cameraPreset || scene.camera || 'orbit-dron';
  // High-angle diagonal picado in apartment-hallway for dramatic drone parallax
  const activePreset = isFrozenForChoice
    ? 'choice-eye-zoom'
    : scene.env === 'apartment-hallway' && basePreset !== 'crash-zoom'
      ? 'hallway-picado'
      : basePreset;
  const shakeIntensity = scene.camera === 'camera-shake' || scene.mood === 'twist' ? (scene.camera === 'camera-shake' ? 0.38 : 0.08) : 0;

  return (
    <AbsoluteFill style={{ overflow: 'hidden', backgroundColor: '#0B132B' }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{ fov: 44, near: 0.1, far: 140, position: [0, 4.2, 12] }}
      >
        <DroneCameraRig
          preset={activePreset}
          focusPos={[focusPos[0], 2.5, focusPos[2]]}
          distScale={0.85}
          localFrame={isFrozenForChoice ? choiceLocalFrame : localFrame}
          globalFrame={absFrame}
          durationInFrames={isFrozenForChoice ? choiceDuration : durationInFrames}
          shakeIntensity={isFrozenForChoice ? 0.04 : shakeIntensity}
          floatAmplitude={isFrozenForChoice ? 0.03 : 0.08}
        />

        <ToonWorld3D
          env={scene.env || 'office'}
          mood={scene.mood || 'tension'}
          prop={scene.prop || null}
          localFrame={localFrame}
        />

        {actors.map((actor, idx) => (
          <BillboardCharacter
            key={`${scene.id}-bb-${idx}`}
            role={actor.role || 'bruno'}
            variant={actor.variant || null}
            position={mapActorTo3D(actor, idx, actors.length)}
            scale={actor.scale || 1.0}
            emotion={actor.emotion || 'neutral'}
            action={actor.action || 'idle'}
            handProp={actor.handProp || null}
            flip={Boolean(actor.flip)}
            localFrame={localFrame}
          />
        ))}
      </ThreeCanvas>

      {/* Atmospheric Dark Suspense Vignette */}
      <div
        style={{
          position: 'absolute',
          inset: 0,
          background:
            scene.mood === 'twist'
              ? 'radial-gradient(ellipse at center, rgba(0,0,0,0) 44%, rgba(153, 27, 27, 0.44) 100%)'
              : 'radial-gradient(ellipse at center, rgba(0,0,0,0) 52%, rgba(2, 6, 23, 0.48) 100%)',
          pointerEvents: 'none',
          zIndex: 35,
        }}
      />

      <SurvivalHud
        hud={scene.hud}
        localFrame={localFrame}
        globalFrame={absFrame}
        baseClock={baseClock}
        hidden={isFrozenForChoice}
      />
    </AbsoluteFill>
  );
};

/**
 * 3D Toon Cel-Shaded + Articulated Character composition for "--channel=bruno".
 */
export const BrunoToon3D = () => {
  const scenes = timeline.scenes || [];
  const baseClock = (scenes[0] && scenes[0].hud && scenes[0].hud.clock) || '02:05';
  const choiceStartFrame =
    timeline.choice && typeof timeline.choice.startFrame === 'number'
      ? timeline.choice.startFrame
      : null;

  const freezeSceneIdx =
    choiceStartFrame !== null
      ? scenes.findIndex((s) => choiceStartFrame >= s.startFrame && choiceStartFrame < s.endFrame)
      : -1;

  return (
    <AbsoluteFill style={{ backgroundColor: '#0B132B' }}>
      <Audio src={staticFile('audio/master-mix.wav')} />

      {scenes.map((scene, idx) => {
        if (freezeSceneIdx !== -1 && idx > freezeSceneIdx) return null;
        const dur =
          freezeSceneIdx !== -1 && idx === freezeSceneIdx
            ? Math.max(1, timeline.totalFrames - scene.startFrame)
            : Math.max(1, scene.endFrame - scene.startFrame);

        return (
          <Sequence key={scene.id} from={scene.startFrame} durationInFrames={dur}>
            <BrunoToonScene scene={scene} choiceStartFrame={choiceStartFrame} baseClock={baseClock} />
          </Sequence>
        );
      })}

      {/* Subtle lower-third contrast gradient */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 460,
          background: 'linear-gradient(0deg, rgba(8,11,18,0.48) 0%, rgba(8,11,18,0) 100%)',
          pointerEvents: 'none',
          zIndex: 60,
        }}
      />

      <ChoiceOverlay />
      <OneWordSubtitles />
    </AbsoluteFill>
  );
};
