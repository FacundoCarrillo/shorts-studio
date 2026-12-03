import React, { useMemo } from 'react';
import {
  AbsoluteFill,
  Audio,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { ThreeCanvas } from '@remotion/three';
import timeline from '../data/timeline.json';
import { DroneCameraRig } from './DroneCameraRig';

const FONT = "'Montserrat', 'Segoe UI Black', 'Arial Black', Impact, sans-serif";
const MONO = "'Consolas', 'Courier New', monospace";

/**
 * Automatic anti-monotony per-episode studio palettes (sky, pastel floor, lighting, dummy skin & badge accent).
 */
const SABIASQUE_PALETTES = [
  { sky: '#E0F2FE', floor: '#DCFCE7', keyLight: '#FFFBEB', rimLight: '#93C5FD', dummy: '#60A5FA', accent: '#FACC15' },
  { sky: '#FEF3C7', floor: '#FCE7F3', keyLight: '#FFFFFF', rimLight: '#F9A8D4', dummy: '#F472B6', accent: '#38BDF8' },
  { sky: '#EDE9FE', floor: '#DBEAFE', keyLight: '#FFFBEB', rimLight: '#C4B5FD', dummy: '#8B5CF6', accent: '#FACC15' },
  { sky: '#ECFDF5', floor: '#FEF9C3', keyLight: '#FFFFFF', rimLight: '#6EE7B7', dummy: '#10B981', accent: '#FB923C' },
  { sky: '#FFE4E6', floor: '#E0E7FF', keyLight: '#FFFBEB', rimLight: '#FDA4AF', dummy: '#F43F5E', accent: '#FACC15' },
  { sky: '#CFFAFE', floor: '#F3E8FF', keyLight: '#FFFFFF', rimLight: '#67E8F9', dummy: '#06B6D4', accent: '#FACC15' },
  { sky: '#FFEDD5', floor: '#DCFCE7', keyLight: '#FFFBEB', rimLight: '#FDBA74', dummy: '#EA580C', accent: '#38BDF8' },
  { sky: '#F1F5F9', floor: '#E0F2FE', keyLight: '#FFFFFF', rimLight: '#94A3B8', dummy: '#2563EB', accent: '#4ADE80' },
];

function getStudioPalette(episodeNumber = 1) {
  return SABIASQUE_PALETTES[Math.max(0, Number(episodeNumber || 1) - 1) % SABIASQUE_PALETTES.length];
}

const EMPHASIS_WORDS = new Set([
  'SABÍAS', 'SABIAS', 'MUERAS', 'PROBABLE', 'TONELADAS', 'METROS', 'CABALLOS',
  'FUERZA', 'RUEDAS', 'MOTORES', 'VELOCIDAD', 'KILÓMETROS', 'KILOMETROS',
  'EMPUJE', 'NEWTONS', 'PRESIÓN', 'PRESION', 'BARES', 'ACERO', 'SEGUIME',
  'DATOS', 'LOCOMOTORA', 'COHETE', 'AVIÓN', 'AVION', 'TANQUE', 'EXCAVADORA',
  'CRUCERO', 'PORTAAVIONES', 'HELICÓPTERO', 'HELICOPTERO', 'PRENSA', 'TREN',
  'CAMIÓN', 'CAMION', 'GRÚA', 'GRUA', 'BIG', 'BOY', 'BAGGER', 'SATURNO',
  'AIRBUS', 'SHINKANSEN', 'STARSHIP', 'ABRAMS', 'BELAZ',
]);

function normalizeWord(w) {
  return String(w || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9.,]/g, '');
}

/**
 * Computes exact trigger frame for each technical badge by matching ElevenLabs wordTimestamps.
 */
function resolveBadgeTriggerFrames(badges, words, totalFrames, impactFrame) {
  const safeBadges = Array.isArray(badges) ? badges : [];
  const startWindow = Math.round(totalFrames * 0.22);
  const endWindow = Math.max(startWindow + 30, impactFrame - 18);

  return safeBadges.map((badge, idx) => {
    const trig = normalizeWord(badge.trigger || badge.value || '');
    const trigDigits = trig.replace(/[^0-9]/g, '');
    let foundFrame = null;

    if (trig && Array.isArray(words)) {
      for (const w of words) {
        const nw = normalizeWord(w.word);
        const wDigits = nw.replace(/[^0-9]/g, '');
        if (
          (nw && nw === trig) ||
          (trigDigits.length >= 2 && wDigits && wDigits === trigDigits) ||
          (trig.length >= 4 && nw.includes(trig))
        ) {
          foundFrame = Math.max(12, w.startFrame);
          break;
        }
      }
    }

    if (foundFrame === null) {
      const ratio = safeBadges.length <= 1 ? 0.5 : idx / (safeBadges.length - 1);
      foundFrame = Math.round(startWindow + (endWindow - startWindow) * ratio);
    }

    return {
      ...badge,
      appearFrame: foundFrame,
    };
  });
}

/**
 * Groups wordTimestamps into punchy 2-3 word blocks for upper-centered subtitles.
 */
function buildSubtitleBlocks(words) {
  const blocks = [];
  let i = 0;
  while (i < words.length) {
    const chunk = [words[i]];
    let chars = String(words[i].word || '').length;
    const endsHard = (w) => /[.!?…]$/.test(String(w || '').trim());

    while (
      chunk.length < 3 &&
      i + chunk.length < words.length &&
      !endsHard(chunk[chunk.length - 1].word)
    ) {
      const next = words[i + chunk.length];
      const nextLen = String(next.word || '').length;
      if (chars + 1 + nextLen > 19 && chunk.length >= 2) break;
      chunk.push(next);
      chars += 1 + nextLen;
      if (/[,;:]$/.test(String(next.word || '').trim()) && chunk.length >= 2) break;
    }

    blocks.push({
      key: `${chunk[0].index}-${chunk[chunk.length - 1].index}`,
      tokens: chunk.map((w) => String(w.word || '').trim().toUpperCase()),
      startFrame: chunk[0].startFrame,
      endFrame: chunk[chunk.length - 1].endFrame,
      totalChars: chars,
    });
    i += chunk.length;
  }

  for (let k = 0; k < blocks.length - 1; k++) {
    if (blocks[k].endFrame > blocks[k + 1].startFrame) {
      blocks[k].endFrame = blocks[k + 1].startFrame;
    }
  }
  return blocks;
}

/**
 * Stylized minimalist 3D pastel dummy (spherical head + cylindrical torso/limbs).
 * Performs casual everyday pose until comedic ragdoll impact launch!
 */
const MinimalistDummy3D = ({
  pose = 'standing',
  color = '#60A5FA',
  frame = 0,
  impactFrame = 420,
}) => {
  const isSitting = pose === 'sitting-coffee';
  const isPhone = pose === 'standing-phone';

  const framesToImpact = impactFrame - frame;
  const panicWindow = framesToImpact <= 16 && framesToImpact > 0;
  const hit = frame >= impactFrame;

  // Deterministic comedic ragdoll launch after impact
  const dt = Math.max(0, frame - impactFrame);
  const posX = hit ? dt * 0.58 : 0;
  const posY = hit ? Math.max(0, dt * 0.62 - 0.025 * dt * dt) + 0.4 : isSitting ? 0.25 : 0;
  const posZ = hit ? dt * 0.42 : 0;
  const rotX = hit ? dt * 0.42 : 0;
  const rotZ = hit ? -dt * 0.55 : 0;
  const rotY = hit ? dt * 0.35 : 0.22;

  const idleBob = hit ? 0 : Math.sin(frame * 0.14) * 0.04;
  const headLookX = panicWindow ? -0.35 : isPhone ? 0.32 : Math.sin(frame * 0.08) * 0.05;
  const headLookY = panicWindow ? -0.25 : Math.sin(frame * 0.06) * 0.12;

  const leftArmX = panicWindow ? -2.4 : isPhone ? -0.85 : isSitting ? -0.65 : Math.sin(frame * 0.12) * 0.12;
  const rightArmX = panicWindow ? -2.4 : isPhone ? -0.85 : isSitting ? -0.95 + Math.sin(frame * 0.18) * 0.14 : -Math.sin(frame * 0.12) * 0.12;

  // Hide once launched far off-screen
  if (dt > 45) return null;

  return (
    <group position={[posX, posY + idleBob, posZ]} rotation={[rotX, rotY, rotZ]}>
      {/* LEGS */}
      <group position={[-0.24, isSitting ? 1.15 : 1.1, 0]} rotation={[isSitting ? -1.45 : 0, 0, 0]}>
        <mesh position={[0, -0.52, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.12, 1.05, 18]} />
          <meshStandardMaterial color="#334155" roughness={0.45} />
        </mesh>
        <mesh position={[0, -1.04, 0.08]} castShadow>
          <sphereGeometry args={[0.16, 16, 16]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
        </mesh>
      </group>
      <group position={[0.24, isSitting ? 1.15 : 1.1, 0]} rotation={[isSitting ? -1.45 : 0, 0, 0]}>
        <mesh position={[0, -0.52, 0]} castShadow>
          <cylinderGeometry args={[0.14, 0.12, 1.05, 18]} />
          <meshStandardMaterial color="#334155" roughness={0.45} />
        </mesh>
        <mesh position={[0, -1.04, 0.08]} castShadow>
          <sphereGeometry args={[0.16, 16, 16]} />
          <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
        </mesh>
      </group>

      {/* TORSO (smooth rounded capsule look) */}
      <mesh position={[0, 1.78, 0]} castShadow>
        <cylinderGeometry args={[0.42, 0.38, 1.18, 24]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      <mesh position={[0, 2.35, 0]} castShadow>
        <sphereGeometry args={[0.42, 20, 20]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>
      <mesh position={[0, 1.18, 0]} castShadow>
        <sphereGeometry args={[0.38, 20, 20]} />
        <meshStandardMaterial color={color} roughness={0.35} />
      </mesh>

      {/* LEFT ARM */}
      <group position={[-0.56, 2.22, 0]} rotation={[leftArmX, 0, 0.18]}>
        <mesh position={[0, -0.46, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.11, 0.92, 16]} />
          <meshStandardMaterial color={color} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.94, 0]} castShadow>
          <sphereGeometry args={[0.13, 14, 14]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.4} />
        </mesh>
      </group>

      {/* RIGHT ARM */}
      <group position={[0.56, 2.22, 0]} rotation={[rightArmX, 0, -0.18]}>
        <mesh position={[0, -0.46, 0]} castShadow>
          <cylinderGeometry args={[0.12, 0.11, 0.92, 16]} />
          <meshStandardMaterial color={color} roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.94, 0]} castShadow>
          <sphereGeometry args={[0.13, 14, 14]} />
          <meshStandardMaterial color="#FDE68A" roughness={0.4} />
        </mesh>

        {/* Tiny pastel smartphone or coffee mug in hand */}
        {isPhone && !panicWindow && (
          <mesh position={[-0.25, -0.92, 0.18]} rotation={[0.4, 0, 0]}>
            <boxGeometry args={[0.26, 0.44, 0.05]} />
            <meshStandardMaterial color="#1E293B" emissive="#38BDF8" emissiveIntensity={0.6} />
          </mesh>
        )}
        {isSitting && !panicWindow && (
          <mesh position={[-0.08, -0.94, 0.14]}>
            <cylinderGeometry args={[0.12, 0.1, 0.24, 14]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.3} />
          </mesh>
        )}
      </group>

      {/* SPHERICAL MINIMALIST HEAD */}
      <group position={[0, 3.08, 0]} rotation={[headLookX, headLookY, 0]}>
        <mesh castShadow>
          <sphereGeometry args={[0.56, 28, 28]} />
          <meshStandardMaterial color="#FEF3C7" roughness={0.38} />
        </mesh>
        {/* Minimalist dot eyes */}
        <mesh position={[-0.19, 0.06, 0.51]}>
          <sphereGeometry args={[panicWindow ? 0.085 : 0.065, 14, 14]} />
          <meshStandardMaterial color="#0F172A" roughness={0.2} />
        </mesh>
        <mesh position={[0.19, 0.06, 0.51]}>
          <sphereGeometry args={[panicWindow ? 0.085 : 0.065, 14, 14]} />
          <meshStandardMaterial color="#0F172A" roughness={0.2} />
        </mesh>
        {/* Open O mouth when panicking right before impact */}
        {panicWindow && (
          <mesh position={[0, -0.18, 0.52]}>
            <sphereGeometry args={[0.11, 14, 14]} />
            <meshStandardMaterial color="#7F1D1D" />
          </mesh>
        )}
      </group>
    </group>
  );
};

/**
 * Clean minimalist pastel stage environment matching the episode's everyday action.
 */
const MinimalistStage3D = ({ stagePreset = 'train-track', dummyPose = 'standing', frame = 0, impactFrame = 420, palette = SABIASQUE_PALETTES[0] }) => {
  const showCafeProps = stagePreset === 'cafe-table' || dummyPose === 'sitting-coffee';
  const hit = frame >= impactFrame;
  const shockT = Math.min(1, Math.max(0, (frame - impactFrame) / 14));

  return (
    <group>
      {/* Bright pastel studio sky & clean depth fog (rotates per episode) */}
      <color attach="background" args={[palette.sky]} />
      <fog attach="fog" args={[palette.sky, 38, 125]} />

      {/* Clean studio 3-point lighting */}
      <hemisphereLight args={['#FFFFFF', '#CBD5E1', 1.15]} />
      <ambientLight intensity={0.55} />
      <directionalLight position={[14, 26, 18]} intensity={1.75} color={palette.keyLight} castShadow />
      <directionalLight position={[-14, 14, -10]} intensity={0.65} color={palette.rimLight} />

      {/* Pastel Matte Studio Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
        <planeGeometry args={[240, 240]} />
        <meshStandardMaterial
          color={
            stagePreset === 'quarry'
              ? '#FDE68A'
              : stagePreset === 'dock'
                ? '#67E8F9'
                : stagePreset === 'factory-floor'
                  ? '#E2E8F0'
                  : palette.floor
          }
          roughness={0.85}
        />
      </mesh>

      {/* Train Track */}
      {stagePreset === 'train-track' && (
        <group>
          <mesh position={[0, 0.03, -24]} receiveShadow>
            <boxGeometry args={[5.4, 0.06, 120]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.9} />
          </mesh>
          {Array.from({ length: 28 }).map((_, i) => (
            <mesh key={i} position={[0, 0.09, 10 - i * 3.0]} receiveShadow>
              <boxGeometry args={[4.4, 0.14, 0.45]} />
              <meshStandardMaterial color="#92400E" roughness={0.8} />
            </mesh>
          ))}
          {[-1.45, 1.45].map((x) => (
            <mesh key={x} position={[x, 0.22, -24]}>
              <boxGeometry args={[0.2, 0.18, 120]} />
              <meshStandardMaterial color="#64748B" metalness={0.75} roughness={0.25} />
            </mesh>
          ))}
        </group>
      )}

      {/* Runway / Street */}
      {(stagePreset === 'runway' || stagePreset === 'street-sidewalk' || stagePreset === 'cafe-table') && (
        <group>
          <mesh position={[0, 0.04, -24]} receiveShadow>
            <boxGeometry args={[8.5, 0.08, 120]} />
            <meshStandardMaterial color="#334155" roughness={0.85} />
          </mesh>
          {Array.from({ length: 16 }).map((_, i) => (
            <mesh key={i} position={[0, 0.09, 8 - i * 5.2]}>
              <boxGeometry args={[0.36, 0.03, 2.4]} />
              <meshStandardMaterial color="#F8FAFC" />
            </mesh>
          ))}
          {/* Loose sidewalk tile prop */}
          {stagePreset === 'street-sidewalk' && (
            <mesh position={[0.4, 0.12, 0.3]} rotation={[0.08, 0.1, -0.07]}>
              <boxGeometry args={[1.6, 0.12, 1.6]} />
              <meshStandardMaterial color="#CBD5E1" roughness={0.7} />
            </mesh>
          )}
        </group>
      )}

      {/* Launch Pad / Factory Target Box */}
      {(stagePreset === 'launch-pad' || stagePreset === 'factory-floor') && (
        <group>
          <mesh position={[0, 0.05, 0]} receiveShadow>
            <cylinderGeometry args={[4.8, 5.2, 0.1, 32]} />
            <meshStandardMaterial color="#475569" roughness={0.7} />
          </mesh>
          <mesh position={[0, 0.11, 0]}>
            <cylinderGeometry args={[3.4, 3.4, 0.04, 32]} />
            <meshStandardMaterial color="#FACC15" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.13, 0]}>
            <cylinderGeometry args={[2.7, 2.7, 0.04, 32]} />
            <meshStandardMaterial color="#334155" roughness={0.7} />
          </mesh>
        </group>
      )}

      {/* Dock Pier */}
      {stagePreset === 'dock' && (
        <mesh position={[0, 0.25, 2]} receiveShadow>
          <boxGeometry args={[5.5, 0.5, 16]} />
          <meshStandardMaterial color="#B45309" roughness={0.8} />
        </mesh>
      )}

      {/* Cute Minimalist Café Table & Chair when sitting */}
      {showCafeProps && !hit && (
        <group>
          {/* Pastel Chair behind dummy */}
          <mesh position={[0, 0.6, -0.35]} castShadow>
            <boxGeometry args={[1.05, 0.14, 1.0]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
          </mesh>
          <mesh position={[0, 1.25, -0.8]} castShadow>
            <boxGeometry args={[1.05, 1.25, 0.14]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
          </mesh>
          {/* Round White Café Table in front */}
          <mesh position={[0, 1.38, 1.35]} castShadow receiveShadow>
            <cylinderGeometry args={[0.92, 0.92, 0.12, 24]} />
            <meshStandardMaterial color="#FFFFFF" roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.7, 1.35]} castShadow>
            <cylinderGeometry args={[0.1, 0.12, 1.36, 14]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.5} roughness={0.35} />
          </mesh>
          <mesh position={[0, 0.06, 1.35]}>
            <cylinderGeometry args={[0.55, 0.6, 0.1, 18]} />
            <meshStandardMaterial color="#94A3B8" metalness={0.5} roughness={0.35} />
          </mesh>
        </group>
      )}

      {/* Comedic Impact Shockwave Ring on the ground */}
      {hit && shockT < 1 && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.18, 0]}>
          <ringGeometry args={[0.8 + shockT * 7.0, 1.5 + shockT * 7.8, 32]} />
          <meshStandardMaterial
            color="#FACC15"
            emissive="#FACC15"
            emissiveIntensity={1.2}
            transparent
            opacity={1 - shockT}
          />
        </mesh>
      )}
    </group>
  );
};

/**
 * Colossal 3D Approaching Machine with recognizable silhouettes & animated moving parts
 * (spinning wheels, rotating excavator bucket wheel, jet fans, rocket flames, descending hydraulic press).
 */
const GiantObject3D = ({ giantType = 'locomotive', frame = 0, impactFrame = 420 }) => {
  const isVerticalDrop =
    giantType === 'rocket' || giantType === 'press' || giantType === 'helicopter' || giantType === 'crane';

  // Smooth ominous approach accelerating exponentially into impact!
  const rawProgress = interpolate(frame, [20, impactFrame], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });
  const eased = Math.pow(rawProgress, 2.2);
  const overshoot = Math.min(1, Math.max(0, (frame - impactFrame) / 28));

  const zPos = isVerticalDrop ? -0.4 : interpolate(eased, [0, 1], [-68, -1.5]) + overshoot * 1.6;
  const yPos = isVerticalDrop ? interpolate(eased, [0, 1], [34, 0.1]) : 0;
  const wheelSpin = frame * 0.42;

  return (
    <group position={[0, yPos, zPos]}>
      {/* 1. LOCOMOTIVE (Union Pacific Big Boy / Heavy Freight) */}
      {giantType === 'locomotive' && (
        <group>
          {/* Main black steel boiler */}
          <mesh position={[0, 3.6, -7.0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[2.15, 2.15, 16, 24]} />
            <meshStandardMaterial color="#18181B" roughness={0.38} metalness={0.55} />
          </mesh>
          {/* Front smokebox door + golden Union Pacific plate */}
          <mesh position={[0, 3.6, 1.15]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[1.95, 2.05, 0.4, 24]} />
            <meshStandardMaterial color="#27272A" metalness={0.6} roughness={0.35} />
          </mesh>
          {/* Blazing headlight */}
          <mesh position={[0, 4.95, 1.25]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.58, 0.58, 0.45, 18]} />
            <meshStandardMaterial color="#FEF9C3" emissive="#FACC15" emissiveIntensity={2.2} />
          </mesh>
          {/* Iron cowcatcher wedge */}
          <mesh position={[0, 1.05, 1.5]} rotation={[0.42, 0, 0]} castShadow>
            <boxGeometry args={[4.4, 1.6, 1.5]} />
            <meshStandardMaterial color="#3F3F46" metalness={0.65} roughness={0.35} />
          </mesh>
          {/* Smokestack + animated cartoon steam puffs */}
          <mesh position={[0, 6.2, -0.4]} castShadow>
            <cylinderGeometry args={[0.58, 0.46, 1.4, 16]} />
            <meshStandardMaterial color="#18181B" metalness={0.5} />
          </mesh>
          {[0, 1, 2, 3].map((p) => {
            const age = ((frame * 0.14 + p * 0.9) % 3.6);
            return (
              <mesh key={p} position={[Math.sin(age * 2) * 0.4, 7.2 + age * 1.4, -0.5 - age * 1.8]}>
                <sphereGeometry args={[0.55 + age * 0.28, 12, 12]} />
                <meshStandardMaterial color="#F8FAFC" transparent opacity={Math.max(0.15, 0.85 - age * 0.2)} />
              </mesh>
            );
          })}
          {/* Engineer Cab behind boiler */}
          <mesh position={[0, 4.6, -15.6]} castShadow>
            <boxGeometry args={[4.8, 5.4, 4.8]} />
            <meshStandardMaterial color="#18181B" roughness={0.4} metalness={0.4} />
          </mesh>
          <mesh position={[0, 5.6, -13.15]}>
            <boxGeometry args={[3.8, 1.3, 0.15]} />
            <meshStandardMaterial color="#FACC15" emissive="#CA8A04" emissiveIntensity={0.7} />
          </mesh>
          {/* Spinning crimson-rimmed drive wheels */}
          {[-0.8, -3.4, -6.0, -8.6, -11.2, -13.8].map((wz, idx) => (
            <group key={idx} position={[0, 1.15, wz]}>
              {[-2.1, 2.1].map((wx) => (
                <group key={wx} position={[wx, 0, 0]} rotation={[wheelSpin, 0, 0]}>
                  <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                    <cylinderGeometry args={[1.1, 1.1, 0.36, 18]} />
                    <meshStandardMaterial color="#DC2626" metalness={0.5} roughness={0.35} />
                  </mesh>
                  <mesh position={[0, 0.55, 0]}>
                    <boxGeometry args={[0.42, 0.55, 0.2]} />
                    <meshStandardMaterial color="#E2E8F0" metalness={0.8} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
      )}

      {/* 2. GIANT AIRPLANE (Airbus A380 / Antonov / Boeing 747 / C-5) */}
      {giantType === 'airplane' && (
        <group position={[0, 2.6, 0]}>
          {/* Main white cylindrical fuselage */}
          <mesh position={[0, 0.4, -7.5]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[2.35, 2.35, 18, 28]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.28} metalness={0.15} />
          </mesh>
          {/* Nose dome */}
          <mesh position={[0, 0.25, 1.4]} scale={[1, 0.92, 1.4]} castShadow>
            <sphereGeometry args={[2.32, 24, 24]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.28} />
          </mesh>
          {/* Cockpit dark glass */}
          <mesh position={[0, 1.15, 3.0]} rotation={[0.25, 0, 0]}>
            <boxGeometry args={[2.6, 0.72, 0.7]} />
            <meshStandardMaterial color="#0F172A" roughness={0.12} metalness={0.8} />
          </mesh>
          {/* Airline blue cheatline */}
          <mesh position={[0, 0.2, -7.5]}>
            <boxGeometry args={[4.76, 0.45, 17.5]} />
            <meshStandardMaterial color="#2563EB" roughness={0.35} />
          </mesh>
          {/* Massive swept wings */}
          <mesh position={[-8.2, -0.3, -7.8]} rotation={[0, 0.28, -0.06]} castShadow>
            <boxGeometry args={[14.5, 0.45, 4.4]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.3} />
          </mesh>
          <mesh position={[8.2, -0.3, -7.8]} rotation={[0, -0.28, 0.06]} castShadow>
            <boxGeometry args={[14.5, 0.45, 4.4]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.3} />
          </mesh>
          {/* Tail fin */}
          <mesh position={[0, 4.8, -15.5]} rotation={[-0.22, 0, 0]} castShadow>
            <boxGeometry args={[0.5, 6.2, 4.4]} />
            <meshStandardMaterial color="#2563EB" roughness={0.3} />
          </mesh>
          {/* 4 Underwing Jet Engines with spinning fans */}
          {[-9.6, -5.2, 5.2, 9.6].map((ex, idx) => (
            <group key={idx} position={[ex, -1.2, -5.2]}>
              <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
                <cylinderGeometry args={[0.92, 0.85, 2.8, 18]} />
                <meshStandardMaterial color="#CBD5E1" metalness={0.5} roughness={0.3} />
              </mesh>
              <group position={[0, 0, 1.42]} rotation={[0, 0, frame * 0.95]}>
                <mesh>
                  <boxGeometry args={[1.45, 0.2, 0.08]} />
                  <meshStandardMaterial color="#1E293B" />
                </mesh>
                <mesh rotation={[0, 0, Math.PI / 2]}>
                  <boxGeometry args={[1.45, 0.2, 0.08]} />
                  <meshStandardMaterial color="#1E293B" />
                </mesh>
              </group>
            </group>
          ))}
        </group>
      )}

      {/* 3. BAGGER 293 / GIANT MINING EXCAVATOR */}
      {giantType === 'excavator' && (
        <group>
          {/* Spinning colossal bucket wheel at front */}
          <group position={[0, 4.2, 0.6]} rotation={[frame * 0.14, 0, 0]}>
            <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
              <torusGeometry args={[3.5, 0.36, 12, 24]} />
              <meshStandardMaterial color="#EAB308" roughness={0.4} metalness={0.3} />
            </mesh>
            {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map((b) => {
              const ang = (b / 12) * Math.PI * 2;
              return (
                <group key={b} rotation={[ang, 0, 0]}>
                  <mesh position={[0, 3.85, 0]} castShadow>
                    <boxGeometry args={[1.15, 0.95, 0.9]} />
                    <meshStandardMaterial color="#475569" metalness={0.6} roughness={0.35} />
                  </mesh>
                  <mesh position={[0, 1.8, 0]}>
                    <boxGeometry args={[0.25, 3.4, 0.25]} />
                    <meshStandardMaterial color="#CA8A04" />
                  </mesh>
                </group>
              );
            })}
          </group>
          {/* Giant Boom & Main Industrial Housing */}
          <mesh position={[0, 4.4, -7.5]} castShadow>
            <boxGeometry args={[2.6, 2.2, 14]} />
            <meshStandardMaterial color="#FACC15" roughness={0.45} />
          </mesh>
          <mesh position={[0, 6.2, -14.5]} castShadow>
            <boxGeometry args={[7.5, 8.2, 8.5]} />
            <meshStandardMaterial color="#EAB308" roughness={0.45} />
          </mesh>
          {/* Crawler treads */}
          {[-3.2, 3.2].map((tx) => (
            <mesh key={tx} position={[tx, 1.1, -14.5]} castShadow>
              <boxGeometry args={[1.8, 2.2, 10]} />
              <meshStandardMaterial color="#1E293B" roughness={0.7} />
            </mesh>
          ))}
        </group>
      )}

      {/* 4. GIANT ROCKET (Saturno V / Starship / Falcon Heavy) */}
      {giantType === 'rocket' && (
        <group>
          {/* Rocket body */}
          <mesh position={[0, 8.5, 0]} castShadow>
            <cylinderGeometry args={[2.1, 2.35, 16, 28]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.3} metalness={0.2} />
          </mesh>
          {/* Black Saturn V telemetry stripes */}
          <mesh position={[0, 5.2, 0]}>
            <cylinderGeometry args={[2.28, 2.32, 2.6, 28]} />
            <meshStandardMaterial color="#0F172A" roughness={0.4} />
          </mesh>
          <mesh position={[0, 13.0, 0]}>
            <cylinderGeometry args={[2.15, 2.15, 1.8, 28]} />
            <meshStandardMaterial color="#0F172A" roughness={0.4} />
          </mesh>
          {/* 4 Stabilizer fins */}
          {[0, Math.PI / 2, Math.PI, Math.PI * 1.5].map((rot, idx) => (
            <mesh key={idx} position={[Math.sin(rot) * 2.7, 2.6, Math.cos(rot) * 2.7]} rotation={[0, rot, 0]} castShadow>
              <boxGeometry args={[0.32, 3.8, 2.2]} />
              <meshStandardMaterial color="#DC2626" roughness={0.35} />
            </mesh>
          ))}
          {/* Glowing engine nozzles + pulsing flame cone */}
          <mesh position={[0, 0.6, 0]}>
            <cylinderGeometry args={[1.6, 2.1, 1.2, 18]} />
            <meshStandardMaterial color="#334155" metalness={0.75} roughness={0.3} />
          </mesh>
          <mesh position={[0, -2.0, 0]} rotation={[Math.PI, 0, 0]} scale={[1, 0.85 + Math.sin(frame * 1.1) * 0.22, 1]}>
            <coneGeometry args={[1.9, 4.6, 16]} />
            <meshStandardMaterial color="#F97316" emissive="#FACC15" emissiveIntensity={2.0} transparent opacity={0.9} />
          </mesh>
        </group>
      )}

      {/* 5. GIANT MINING DUMP TRUCK (BelAZ 75710 / Caterpillar 797F / Liebherr T 284) */}
      {giantType === 'dump-truck' && (
        <group>
          {/* Colossal Yellow Dump Bed + Front Grille */}
          <mesh position={[0, 4.8, -5.5]} castShadow>
            <boxGeometry args={[6.8, 4.4, 11.5]} />
            <meshStandardMaterial color="#FACC15" roughness={0.4} />
          </mesh>
          {/* Overhanging front visor canopy */}
          <mesh position={[0, 7.1, 0.4]} rotation={[-0.18, 0, 0]} castShadow>
            <boxGeometry args={[7.0, 0.6, 3.6]} />
            <meshStandardMaterial color="#EAB308" roughness={0.4} />
          </mesh>
          {/* Front radiator grille */}
          <mesh position={[0, 3.8, 0.45]}>
            <boxGeometry args={[4.4, 2.6, 0.4]} />
            <meshStandardMaterial color="#1E293B" metalness={0.6} roughness={0.4} />
          </mesh>
          {/* Upper Operator Cab */}
          <mesh position={[-1.8, 6.2, -0.4]} castShadow>
            <boxGeometry args={[2.1, 1.8, 2.2]} />
            <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.3} />
          </mesh>
          {/* Giant 4m Black Tires with Yellow Rims */}
          {[-2.2, -8.8].map((tz, i) => (
            <group key={i} position={[0, 2.0, tz]}>
              {[-3.4, 3.4].map((tx) => (
                <group key={tx} position={[tx, 0, 0]} rotation={[wheelSpin * 0.7, 0, 0]}>
                  <mesh rotation={[0, 0, Math.PI / 2]} castShadow>
                    <cylinderGeometry args={[2.0, 2.0, 1.4, 20]} />
                    <meshStandardMaterial color="#0F172A" roughness={0.85} />
                  </mesh>
                  <mesh rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[1.0, 1.0, 1.46, 16]} />
                    <meshStandardMaterial color="#FACC15" roughness={0.4} />
                  </mesh>
                </group>
              ))}
            </group>
          ))}
        </group>
      )}

      {/* 6. HYDRAULIC PRESS (50,000-Ton Industrial Ram) */}
      {giantType === 'press' && (
        <group>
          {/* Massive Steel Platen Ram */}
          <mesh position={[0, 2.2, 0]} castShadow>
            <boxGeometry args={[7.4, 4.4, 6.2]} />
            <meshStandardMaterial color="#475569" metalness={0.65} roughness={0.3} />
          </mesh>
          {/* Yellow/Black Hazard Bar */}
          <mesh position={[0, 0.45, 3.16]}>
            <boxGeometry args={[7.45, 0.85, 0.14]} />
            <meshStandardMaterial color="#FACC15" emissive="#CA8A04" emissiveIntensity={0.35} />
          </mesh>
          {/* Twin Hydraulic Cylinders above */}
          {[-2.1, 2.1].map((cx) => (
            <mesh key={cx} position={[cx, 9.5, 0]} castShadow>
              <cylinderGeometry args={[0.95, 0.95, 11, 20]} />
              <meshStandardMaterial color="#CBD5E1" metalness={0.85} roughness={0.18} />
            </mesh>
          ))}
        </group>
      )}

      {/* 7. BULLET TRAIN (Shinkansen / TGV) */}
      {giantType === 'train-bullet' && (
        <group>
          <mesh position={[0, 2.4, -7.5]} castShadow>
            <boxGeometry args={[4.2, 4.0, 16]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.22} />
          </mesh>
          {/* Aerodynamic Cone Nose */}
          <mesh position={[0, 1.9, 2.2]} rotation={[Math.PI / 2, 0, 0]} scale={[1.1, 1.6, 0.9]} castShadow>
            <coneGeometry args={[2.0, 4.8, 24]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.2} />
          </mesh>
          {/* Bold Blue Speed Stripe */}
          <mesh position={[0, 2.1, -6.5]}>
            <boxGeometry args={[4.3, 0.65, 16.5]} />
            <meshStandardMaterial color="#2563EB" />
          </mesh>
          {/* Panoramic Dark Cockpit */}
          <mesh position={[0, 3.25, 1.3]} rotation={[0.42, 0, 0]}>
            <boxGeometry args={[2.8, 0.8, 1.6]} />
            <meshStandardMaterial color="#0F172A" roughness={0.1} metalness={0.8} />
          </mesh>
          {/* LED Headlights */}
          {[-1.2, 1.2].map((x) => (
            <mesh key={x} position={[x, 1.85, 3.1]}>
              <sphereGeometry args={[0.32, 12, 12]} />
              <meshStandardMaterial color="#FFFFFF" emissive="#38BDF8" emissiveIntensity={2.0} />
            </mesh>
          ))}
        </group>
      )}

      {/* 8. BATTLE TANK (M1A2 Abrams / Leopard 2A7) */}
      {giantType === 'tank' && (
        <group>
          <mesh position={[0, 1.75, -3.5]} castShadow>
            <boxGeometry args={[5.4, 2.0, 9.2]} />
            <meshStandardMaterial color="#4D7C0F" roughness={0.65} />
          </mesh>
          <mesh position={[0, 3.4, -3.2]} castShadow>
            <boxGeometry args={[3.8, 1.5, 4.6]} />
            <meshStandardMaterial color="#3F6212" roughness={0.65} />
          </mesh>
          {/* 120mm Cannon Barrel */}
          <mesh position={[0, 3.45, 2.1]} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.24, 0.28, 6.4, 16]} />
            <meshStandardMaterial color="#365314" metalness={0.45} roughness={0.4} />
          </mesh>
          {/* Tracks */}
          {[-2.6, 2.6].map((tx) => (
            <mesh key={tx} position={[tx, 1.0, -3.5]} castShadow>
              <boxGeometry args={[1.1, 1.7, 9.6]} />
              <meshStandardMaterial color="#1E293B" roughness={0.8} />
            </mesh>
          ))}
        </group>
      )}

      {/* 9. GIANT SHIP / AIRCRAFT CARRIER / CRUISE SHIP */}
      {giantType === 'ship' && (
        <group>
          {/* Towering Red Lower Hull + Navy Upper Bow */}
          <mesh position={[0, 2.0, -7.0]} castShadow>
            <boxGeometry args={[8.5, 4.0, 18]} />
            <meshStandardMaterial color="#B91C1C" roughness={0.5} />
          </mesh>
          <mesh position={[0, 5.5, -7.2]} castShadow>
            <boxGeometry args={[8.8, 3.6, 18]} />
            <meshStandardMaterial color="#1E3A8A" roughness={0.4} />
          </mesh>
          {/* Stacked White Superstructure Decks */}
          <mesh position={[0, 9.2, -9.5]} castShadow>
            <boxGeometry args={[7.4, 4.5, 12]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.35} />
          </mesh>
          {/* Pointed Bow Wedge */}
          <mesh position={[0, 3.6, 3.2]} rotation={[0, Math.PI / 4, 0]} castShadow>
            <boxGeometry args={[5.8, 7.2, 5.8]} />
            <meshStandardMaterial color="#1E3A8A" roughness={0.4} />
          </mesh>
        </group>
      )}

      {/* 10. HEAVY HELICOPTER (Mil Mi-26 / Chinook) */}
      {giantType === 'helicopter' && (
        <group>
          <mesh position={[0, 2.6, -2.0]} castShadow>
            <boxGeometry args={[4.4, 3.6, 11.5]} />
            <meshStandardMaterial color="#475569" roughness={0.45} />
          </mesh>
          <mesh position={[0, 2.4, 3.9]}>
            <boxGeometry args={[3.6, 2.0, 1.4]} />
            <meshStandardMaterial color="#0F172A" roughness={0.15} metalness={0.8} />
          </mesh>
          {/* Fast-Spinning Main Rotor */}
          <group position={[0, 4.85, -1.5]} rotation={[0, frame * 0.85, 0]}>
            {[0, 1, 2].map((b) => (
              <mesh key={b} rotation={[0, (b * Math.PI) / 3, 0]}>
                <boxGeometry args={[14.5, 0.16, 0.55]} />
                <meshStandardMaterial color="#1E293B" />
              </mesh>
            ))}
          </group>
        </group>
      )}

      {/* 11. GIANT CRANE COUNTERWEIGHT / WRECKING BALL */}
      {giantType === 'crane' && (
        <group>
          {/* Steel cable extending upward */}
          <mesh position={[0, 12, 0]}>
            <cylinderGeometry args={[0.14, 0.14, 22, 10]} />
            <meshStandardMaterial color="#334155" metalness={0.8} />
          </mesh>
          {/* Massive Black Forged Steel Wrecking Ball */}
          <mesh position={[0, 2.6, 0]} castShadow>
            <sphereGeometry args={[2.6, 24, 24]} />
            <meshStandardMaterial color="#18181B" metalness={0.75} roughness={0.28} />
          </mesh>
          {/* Warning Yellow Collar */}
          <mesh position={[0, 5.2, 0]}>
            <cylinderGeometry args={[0.65, 0.9, 0.7, 16]} />
            <meshStandardMaterial color="#FACC15" />
          </mesh>
        </group>
      )}
    </group>
  );
};

/**
 * Dynamic Scene-Aware Drone Camera wrapper for SabiasQue3D:
 * Uses DroneCameraRig with smooth low-altitude tracking flights along the approaching giant machine
 * and damped impact shake on the comedic collision!
 */
const SabiasQueDroneTracker = ({ frame = 0, scenes = [], impactFrame = 420 }) => {
  const activeScene =
    scenes.find((s) => frame >= s.startFrame && frame < s.endFrame) ||
    scenes[scenes.length - 1] || { startFrame: 0, endFrame: 120, cameraPreset: 'fly-through' };
  const localFrame = Math.max(0, frame - activeScene.startFrame);
  const durationInFrames = Math.max(1, activeScene.endFrame - activeScene.startFrame);

  // Damped violent impact shake right at comedic collision
  const dt = frame - impactFrame;
  const impactShake = dt >= 0 && dt < 24 ? Math.exp(-dt * 0.13) * 0.85 : 0;

  // Low-altitude tracking drone trajectory per beat (pull-back -> fly-through -> aerial-reveal -> crash-zoom)
  const preset = activeScene.cameraPreset || 'fly-through';
  const beatCoords =
    activeScene.beat === 'accion'
      ? { cameraStart: [1.6, 3.1, 6.8], cameraEnd: [3.4, 3.9, 10.4], lookAtStart: [0, 2.7, 0], lookAtEnd: [0, 2.5, -2.5] }
      : activeScene.beat === 'remate'
        ? { cameraStart: [4.2, 4.6, 12.6], cameraEnd: [2.4, 3.6, 9.2], lookAtStart: [0, 2.6, -1.5], lookAtEnd: [0, 2.9, -1.0] }
        : null;

  return (
    <DroneCameraRig
      preset={preset}
      cameraStart={beatCoords ? beatCoords.cameraStart : null}
      cameraEnd={beatCoords ? beatCoords.cameraEnd : null}
      lookAtStart={beatCoords ? beatCoords.lookAtStart : null}
      lookAtEnd={beatCoords ? beatCoords.lookAtEnd : null}
      focusPos={[0, 2.7, -1.6]}
      distScale={0.86}
      localFrame={localFrame}
      globalFrame={frame}
      durationInFrames={durationInFrames}
      shakeIntensity={impactShake}
      floatAmplitude={0.08}
    />
  );
};

/**
 * Upper-centered 2-3 word subtitles in bold yellow/white.
 */
const SabiasQueSubtitles = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const blocks = useMemo(() => buildSubtitleBlocks(timeline.wordTimestamps || []), []);
  const active = blocks.find((b) => frame >= b.startFrame && frame < b.endFrame);
  if (!active) return null;

  const localFrame = Math.max(0, frame - active.startFrame);
  const pop = spring({
    fps,
    frame: localFrame,
    config: { damping: 14, stiffness: 320, mass: 0.55 },
  });
  const scale = interpolate(pop, [0, 1], [0.82, 1.0]);
  const fontSize = active.totalChars > 16 ? 66 : active.totalChars > 12 ? 74 : 82;

  return (
    <div
      style={{
        position: 'absolute',
        top: 158,
        left: 38,
        right: 168,
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        pointerEvents: 'none',
        zIndex: 80,
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          flexWrap: 'wrap',
          justifyContent: 'center',
          gap: '10px 16px',
          transform: `scale(${scale})`,
          maxWidth: 960,
        }}
      >
        {active.tokens.map((token, idx) => {
          const clean = token.replace(/[¡!¿?.,;:"'()]/g, '');
          const isHighlight = /\d/.test(clean) || EMPHASIS_WORDS.has(clean);
          return (
            <span
              key={idx}
              style={{
                fontFamily: FONT,
                fontWeight: 900,
                fontSize,
                lineHeight: 1.08,
                color: isHighlight ? '#FACC15' : '#FFFFFF',
                WebkitTextStroke: '7px #0F172A',
                paintOrder: 'stroke fill',
                textShadow: '0 6px 0 #0F172A, 0 12px 22px rgba(15, 23, 42, 0.45)',
              }}
            >
              {token}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/**
 * Floating technical spec badges synchronized to ElevenLabs wordTimestamps.
 */
const FloatingTechBadges = ({ badges = [], impactFrame = 420, accentColor = '#FACC15' }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const resolved = useMemo(
    () => resolveBadgeTriggerFrames(badges, timeline.wordTimestamps || [], timeline.totalFrames, impactFrame),
    [badges, impactFrame]
  );

  return (
    <div
      style={{
        position: 'absolute',
        top: 390,
        left: 36,
        right: 168,
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: 14,
        pointerEvents: 'none',
        zIndex: 65,
      }}
    >
      {resolved.map((b, idx) => {
        if (frame < b.appearFrame) return <div key={idx} />;
        const pop = spring({
          fps,
          frame: frame - b.appearFrame,
          config: { damping: 12, stiffness: 280, mass: 0.6 },
        });
        const scale = interpolate(pop, [0, 1], [0.4, 1.0]);
        const isRight = idx % 2 === 1;
        const rot = isRight ? 1.4 : -1.4;

        return (
          <div
            key={idx}
            style={{
              display: 'flex',
              flexDirection: 'column',
              alignItems: isRight ? 'flex-end' : 'flex-start',
              justifySelf: isRight ? 'end' : 'start',
              background: 'rgba(15, 23, 42, 0.92)',
              border: `4px solid ${idx % 2 === 0 ? accentColor : '#FFFFFF'}`,
              borderRadius: 20,
              padding: '10px 18px',
              boxShadow: '0 8px 0 rgba(15,23,42,0.45), 0 14px 26px rgba(0,0,0,0.3)',
              transform: `scale(${scale}) rotate(${rot}deg)`,
              transformOrigin: isRight ? 'right center' : 'left center',
            }}
          >
            <span
              style={{
                fontFamily: FONT,
                fontWeight: 800,
                fontSize: 18,
                letterSpacing: 1.2,
                color: '#94A3B8',
              }}
            >
              {b.label}
            </span>
            <span
              style={{
                fontFamily: MONO,
                fontWeight: 900,
                fontSize: 28,
                color: idx % 2 === 0 ? accentColor : '#FFFFFF',
                lineHeight: 1.1,
                marginTop: 2,
              }}
            >
              {b.value}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Main Remotion composition for "--channel=sabiasque" (visualTheme === 'sabiasque-3d').
 * Completely independent from Bruno (ShortVideo) and RobloxDiario (RobloxVideo).
 */
export const SabiasQue3D = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();

  const meta = timeline.sabiasque || {};
  const epNum = timeline.episodeNumber || meta.episodeId || 1;
  const palette = getStudioPalette(epNum);
  const scenes = timeline.scenes || [];
  const punchScene = scenes.find((s) => s.beat === 'remate') || scenes[scenes.length - 1];
  // Impact hits right as the punchline ("lo más probable es que te mueras") begins!
  const impactFrame = punchScene ? Math.max(40, punchScene.startFrame + 6) : Math.round(timeline.totalFrames * 0.72);
  const flashOpacity =
    frame >= impactFrame && frame < impactFrame + 7
      ? interpolate(frame, [impactFrame, impactFrame + 7], [0.75, 0])
      : 0;

  return (
    <AbsoluteFill style={{ backgroundColor: palette.sky, overflow: 'hidden' }}>
      <Audio src={staticFile('audio/master-mix.wav')} />

      {/* Minimalist 3D Pastel World + Dummy + Giant Machine */}
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        camera={{ fov: 44, near: 0.1, far: 180, position: [3.4, 4.2, 10.6] }}
      >
        <SabiasQueDroneTracker
          frame={frame}
          scenes={scenes}
          impactFrame={impactFrame}
        />

        <MinimalistStage3D
          stagePreset={meta.stagePreset || 'train-track'}
          dummyPose={meta.dummyPose || 'standing'}
          frame={frame}
          impactFrame={impactFrame}
          palette={palette}
        />

        <MinimalistDummy3D
          pose={meta.dummyPose || 'standing'}
          color={palette.dummy || meta.dummyColor || '#60A5FA'}
          frame={frame}
          impactFrame={impactFrame}
        />

        <GiantObject3D
          giantType={meta.giantType || 'locomotive'}
          frame={frame}
          impactFrame={impactFrame}
        />
      </ThreeCanvas>

      {/* Brief Comedic White Impact Flash */}
      {flashOpacity > 0 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: '#FFFFFF',
            opacity: flashOpacity,
            pointerEvents: 'none',
            zIndex: 60,
          }}
        />
      )}

      {/* Clean Top Pill Header (respects >= 160px YouTube Shorts right safe zone) */}
      <div
        style={{
          position: 'absolute',
          top: 66,
          left: 38,
          right: 168,
          display: 'flex',
          justifyContent: 'center',
          pointerEvents: 'none',
          zIndex: 75,
        }}
      >
        <div
          style={{
            background: '#0F172A',
            border: `4px solid ${palette.accent}`,
            borderRadius: 999,
            padding: '10px 30px',
            fontFamily: FONT,
            fontWeight: 900,
            fontSize: 30,
            letterSpacing: 1.5,
            color: palette.accent,
            boxShadow: '0 8px 0 rgba(15, 23, 42, 0.35)',
          }}
        >
          ¿SABÍAS QUE...?
        </div>
      </div>

      {/* Upper-Centered 2-3 Word Yellow/White Subtitles */}
      <SabiasQueSubtitles />

      {/* Synchronized Floating Technical Spec Badges */}
      <FloatingTechBadges badges={meta.techBadges || []} impactFrame={impactFrame} accentColor={palette.accent} />
    </AbsoluteFill>
  );
};
