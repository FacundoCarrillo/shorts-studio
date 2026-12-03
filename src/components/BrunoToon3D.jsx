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
import { Billboard } from '@react-three/drei';
import timeline from '../data/timeline.json';
import { DroneCameraRig } from './DroneCameraRig';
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
 * Draws a high-expressivity 2D cel-shaded Billboard character (Curious Facts / animated comic style)
 * with thick black outlines, expressive animated face, role-specific outfit, and props.
 */
function createBillboardCharacterTexture(role = 'bruno', emotion = 'neutral', action = 'idle', mouthOpen = false, flip = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 768;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, 512, 768);
  if (flip) {
    ctx.translate(512, 0);
    ctx.scale(-1, 1);
  }

  const isShadow = role === 'shadow' || role === 'double';
  const isManager = role === 'manager' || role === 'police';
  const skin = isShadow ? '#111827' : '#FCD9B6';
  const hoodie = isShadow ? '#1E1B4B' : isManager ? '#334155' : '#F97316';
  const hoodieShade = isShadow ? '#090D16' : isManager ? '#1E293B' : '#EA580C';
  const pants = isShadow ? '#05070B' : '#1E293B';
  const hairColor = isShadow ? '#020617' : isManager ? '#64748B' : '#27170E';
  const stroke = '#080B12';

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // --- LEGS ---
  ctx.fillStyle = pants;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.roundRect(178, 535, 62, 185, 26);
  ctx.roundRect(272, 535, 62, 185, 26);
  ctx.fill();
  ctx.stroke();

  // Shoes
  ctx.fillStyle = isShadow ? '#0F172A' : '#F8FAFC';
  ctx.beginPath();
  ctx.roundRect(162, 700, 84, 38, 16);
  ctx.roundRect(268, 700, 84, 38, 16);
  ctx.fill();
  ctx.stroke();

  // --- TORSO (Stylized hoodie / uniform with cel-shade shadow band) ---
  ctx.fillStyle = hoodie;
  ctx.beginPath();
  ctx.roundRect(146, 305, 220, 250, 58);
  ctx.fill();
  // Cel-shade right shadow half
  ctx.fillStyle = hoodieShade;
  ctx.beginPath();
  ctx.roundRect(268, 314, 90, 232, 42);
  ctx.fill();
  // Crisp outer outline
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.roundRect(146, 305, 220, 250, 58);
  ctx.stroke();

  // Hoodie front pocket & drawstrings (or badge for manager/police)
  if (!isManager && !isShadow) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.moveTo(222, 322);
    ctx.lineTo(222, 405);
    ctx.moveTo(290, 322);
    ctx.lineTo(290, 405);
    ctx.stroke();
    ctx.fillStyle = hoodieShade;
    ctx.beginPath();
    ctx.roundRect(194, 448, 124, 62, 20);
    ctx.fill();
    ctx.stroke();
  } else if (isManager) {
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.roundRect(284, 368, 46, 32, 8);
    ctx.fill();
    ctx.stroke();
  }

  // --- ARMS (Dynamic by action) ---
  const armsUp = action === 'panicking' || action === 'blocking';
  const pointing = action === 'pointing' || action === 'flashlight';
  const holdingPaper = action === 'holding_rules';

  ctx.fillStyle = hoodie;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 14;

  // Left arm
  ctx.save();
  ctx.translate(152, 345);
  ctx.rotate(armsUp ? -2.35 : holdingPaper ? -0.35 : 0.22);
  ctx.beginPath();
  ctx.roundRect(-28, 0, 56, 175, 26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, 178, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Right arm
  ctx.save();
  ctx.translate(360, 345);
  ctx.rotate(armsUp ? 2.35 : pointing ? -1.15 : holdingPaper ? 0.35 : -0.22);
  ctx.beginPath();
  ctx.roundRect(-28, 0, 56, 175, 26);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(0, 178, 28, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Flashlight prop when action === 'flashlight'
  if (action === 'flashlight') {
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-14, 185, 28, 66, 8);
    ctx.fill();
    ctx.stroke();
    // Glowing light cone
    const cone = ctx.createLinearGradient(0, 248, 0, 420);
    cone.addColorStop(0, 'rgba(254, 240, 138, 0.75)');
    cone.addColorStop(1, 'rgba(254, 240, 138, 0)');
    ctx.fillStyle = cone;
    ctx.beginPath();
    ctx.moveTo(-16, 250);
    ctx.lineTo(16, 250);
    ctx.lineTo(95, 420);
    ctx.lineTo(-95, 420);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();

  // Rules paper prop when holding_rules
  if (holdingPaper) {
    ctx.fillStyle = '#FEF3C7';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.roundRect(198, 425, 118, 132, 10);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#DC2626';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(220, 458); ctx.lineTo(294, 458);
    ctx.moveTo(220, 488); ctx.lineTo(286, 488);
    ctx.moveTo(220, 518); ctx.lineTo(290, 518);
    ctx.stroke();
  }

  // --- EXPRESSIVE HEAD ---
  ctx.fillStyle = skin;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 15;
  ctx.beginPath();
  ctx.arc(256, 194, 118, 0, Math.PI * 2);
  ctx.fill();
  // Subtle right cel-shade crescent on face
  if (!isShadow) {
    ctx.fillStyle = 'rgba(180, 83, 9, 0.14)';
    ctx.beginPath();
    ctx.arc(256, 194, 112, -Math.PI * 0.35, Math.PI * 0.45);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(256, 194, 118, 0, Math.PI * 2);
  ctx.stroke();

  // Stylish spiky/messy cel-shaded hair
  ctx.fillStyle = hairColor;
  ctx.beginPath();
  ctx.moveTo(138, 178);
  ctx.quadraticCurveTo(148, 62, 256, 56);
  ctx.quadraticCurveTo(368, 62, 374, 176);
  ctx.lineTo(346, 136);
  ctx.lineTo(308, 152);
  ctx.lineTo(266, 114);
  ctx.lineTo(212, 152);
  ctx.lineTo(170, 132);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  // --- EYES & EMOTION ---
  if (isShadow) {
    // Creepy glowing crimson/white eyes + eerie grin
    ctx.fillStyle = '#EF4444';
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 22;
    ctx.beginPath();
    ctx.ellipse(212, 196, 18, 14, 0.2, 0, Math.PI * 2);
    ctx.ellipse(300, 196, 18, 14, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(214, 196, 6, 0, Math.PI * 2);
    ctx.arc(298, 196, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(256, 224, 52, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();
  } else {
    const isWide = emotion === 'shocked' || emotion === 'paranoid';
    const eyeRx = isWide ? 28 : 22;
    const eyeRy = isWide ? 34 : 26;
    const pupilR = isWide ? 8 : 11;

    // White sclera
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.ellipse(210, 196, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(302, 196, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pupils + highlight
    ctx.fillStyle = stroke;
    ctx.beginPath();
    ctx.arc(214, 198, pupilR, 0, Math.PI * 2);
    ctx.arc(306, 198, pupilR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(219, 191, 4, 0, Math.PI * 2);
    ctx.arc(311, 191, 4, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrows
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 12;
    if (emotion === 'shocked' || emotion === 'paranoid') {
      ctx.beginPath();
      ctx.moveTo(174, 152); ctx.lineTo(232, 134);
      ctx.moveTo(338, 152); ctx.lineTo(280, 134);
      ctx.stroke();
    } else if (emotion === 'confused') {
      ctx.beginPath();
      ctx.moveTo(176, 154); ctx.lineTo(234, 146);
      ctx.moveTo(280, 156); ctx.lineTo(338, 140);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(178, 156); ctx.lineTo(234, 154);
      ctx.moveTo(278, 154); ctx.lineTo(334, 156);
      ctx.stroke();
    }

    // Mouth (animated talking/shocked/smirk)
    if (emotion === 'shocked' || emotion === 'paranoid') {
      ctx.fillStyle = '#7F1D1D';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.ellipse(256, 266, 30, mouthOpen ? 34 : 24, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(234, 246, 44, 12);
    } else if (emotion === 'smirk') {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.arc(256, 236, 44, Math.PI * 0.18, Math.PI * 0.72);
      ctx.stroke();
    } else if (mouthOpen) {
      ctx.fillStyle = '#7F1D1D';
      ctx.beginPath();
      ctx.roundRect(228, 252, 56, 32, 14);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 11;
      ctx.beginPath();
      ctx.moveTo(226, 266);
      ctx.quadraticCurveTo(256, 276, 286, 264);
      ctx.stroke();
    }

    // Sweat drop on shock/paranoia
    if (isWide) {
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(354, 134);
      ctx.quadraticCurveTo(378, 174, 354, 192);
      ctx.quadraticCurveTo(330, 174, 354, 134);
      ctx.fill();
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * 2D High-Expressivity Billboard Character placed in true 3D coordinates inside the Toon world.
 */
const BillboardCharacter3D = ({
  role = 'bruno',
  position = [0, 0, 0],
  scale = 1.0,
  emotion = 'neutral',
  action = 'idle',
  flip = false,
  localFrame = 0,
}) => {
  const mouthOpen = (Math.floor(localFrame / 5) % 2) === 0;
  const tex = useMemo(
    () => createBillboardCharacterTexture(role, emotion, action, mouthOpen, flip),
    [role, emotion, action, mouthOpen, flip]
  );

  // Expressive animated squash-stretch & walk/panic bounce
  const isMoving = action === 'walking' || action === 'panicking';
  const bounceY = action === 'panicking'
    ? Math.abs(Math.sin(localFrame * 0.55)) * 0.24
    : isMoving
      ? Math.abs(Math.sin(localFrame * 0.28)) * 0.14
      : Math.sin(localFrame * 0.12) * 0.04;
  const tiltZ = action === 'panicking'
    ? Math.sin(localFrame * 0.6) * 0.06
    : action === 'walking'
      ? Math.sin(localFrame * 0.28) * 0.04
      : 0;

  const h = 4.6 * scale;
  const w = h * (512 / 768);

  return (
    <group position={[position[0], position[1], position[2]]}>
      {/* Grounded 3D Contact Shadow Disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[1.15 * scale, 24]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.48} />
      </mesh>

      {/* Camera-facing 2D High-Expressivity Billboard */}
      <Billboard position={[0, h / 2 + bounceY, 0]} follow>
        <mesh rotation={[0, 0, tiltZ]}>
          <planeGeometry args={[w, h]} />
          <meshBasicMaterial map={tex} transparent alphaTest={0.08} side={THREE.DoubleSide} />
        </mesh>
      </Billboard>
    </group>
  );
};

/**
 * Cel-Shaded 3D Toon Environments for Bruno vs. Reglas de Supervivencia.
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
        </group>
      )}

      {/* ==================== 2. APARTMENT HALLWAY (PASILLO NOCTURNO) ==================== */}
      {env === 'apartment-hallway' && (
        <group>
          {/* Dark Wood Floor + Iconic Crimson Carpet Runner */}
          <ToonBox position={[0, -0.25, -10]} args={[10, 0.5, 42]} color="#1E293B" outline={0} />
          <ToonBox position={[0, 0.04, -10]} args={[4.4, 0.08, 42]} color="#991B1B" outline={0.04} />
          {/* Left & Right Corridor Walls */}
          <ToonBox position={[-4.8, 5.2, -10]} args={[0.6, 10.4, 42]} color="#334155" outline={0.04} />
          <ToonBox position={[4.8, 5.2, -10]} args={[0.6, 10.4, 42]} color="#334155" outline={0.04} />
          <ToonBox position={[0, 10.2, -10]} args={[10.2, 0.6, 42]} color="#0F172A" outline={0} />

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
        </group>
      )}

      {/* ==================== 4. POLICE STATION / SUBWAY / SUPERMARKET ==================== */}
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
 * Bruno Survival HUD (respects >= 160px YouTube Shorts right safe zone).
 */
const SurvivalHud = ({ hud = {}, localFrame = 0, hidden = false }) => {
  const { fps } = useVideoConfig();
  if (hidden) return null;
  const enter = spring({ fps, frame: localFrame, config: { damping: 14, stiffness: 200 } });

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

        {hud.clock && (
          <div
            style={{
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
            {hud.clock}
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

const BrunoToonScene = ({ scene, choiceStartFrame = null }) => {
  const rawLocalFrame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const durationInFrames = Math.max(1, scene.endFrame - scene.startFrame);

  const absFrame = scene.startFrame + rawLocalFrame;
  const isFrozenForChoice = choiceStartFrame !== null && absFrame >= choiceStartFrame;
  const localFrame = isFrozenForChoice
    ? Math.max(0, choiceStartFrame - scene.startFrame)
    : rawLocalFrame;

  const actors = Array.isArray(scene.actors) && scene.actors.length > 0
    ? scene.actors
    : [{ role: 'bruno', emotion: 'shocked', action: 'idle' }];

  const focusPos = mapActorTo3D(actors[0], 0, actors.length);
  const preset = scene.cameraPreset || scene.camera || 'orbit-dron';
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
          preset={preset}
          focusPos={[focusPos[0], 2.5, focusPos[2]]}
          distScale={0.85}
          localFrame={localFrame}
          globalFrame={absFrame}
          durationInFrames={durationInFrames}
          shakeIntensity={isFrozenForChoice ? 0 : shakeIntensity}
          floatAmplitude={isFrozenForChoice ? 0 : 0.08}
        />

        <ToonWorld3D
          env={scene.env || 'office'}
          mood={scene.mood || 'tension'}
          prop={scene.prop || null}
          localFrame={localFrame}
        />

        {actors.map((actor, idx) => (
          <BillboardCharacter3D
            key={`${scene.id}-bb-${idx}`}
            role={actor.role || 'bruno'}
            position={mapActorTo3D(actor, idx, actors.length)}
            scale={actor.scale || 1.0}
            emotion={actor.emotion || 'neutral'}
            action={actor.action || 'idle'}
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

      <SurvivalHud hud={scene.hud} localFrame={localFrame} hidden={isFrozenForChoice} />
    </AbsoluteFill>
  );
};

/**
 * 3D Toon Cel-Shaded + 2D High-Expressivity Billboard composition for "--channel=bruno".
 */
export const BrunoToon3D = () => {
  const scenes = timeline.scenes || [];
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
            <BrunoToonScene scene={scene} choiceStartFrame={choiceStartFrame} />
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
