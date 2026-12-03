import React, { useMemo } from 'react';
import * as THREE from 'three';
import { useCurrentFrame } from 'remotion';

/**
 * Generates a crisp classic Roblox face texture on an offscreen HTML5 Canvas.
 * Supported emotions: 'normal', 'scared', 'evil', 'shocked', 'monster'.
 */
function createRobloxFaceTexture(emotion = 'normal', headColor = '#FACC15') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  // Head base fill
  ctx.fillStyle = headColor;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle top/bottom plastic shading
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, 'rgba(255,255,255,0.16)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0)');
  grad.addColorStop(1, 'rgba(0,0,0,0.12)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (emotion === 'monster') {
    // Glowing red menacing eyes + jagged grin
    ctx.fillStyle = '#EF4444';
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 16;
    ctx.beginPath();
    ctx.ellipse(84, 108, 20, 14, 0.25, 0, Math.PI * 2);
    ctx.ellipse(172, 108, 20, 14, -0.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(86, 108, 6, 0, Math.PI * 2);
    ctx.arc(170, 108, 6, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(64, 174);
    ctx.lineTo(86, 160);
    ctx.lineTo(108, 178);
    ctx.lineTo(128, 160);
    ctx.lineTo(148, 178);
    ctx.lineTo(170, 160);
    ctx.lineTo(192, 174);
    ctx.stroke();
  } else if (emotion === 'scared') {
    // Wide panic eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.ellipse(84, 104, 24, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(172, 104, 24, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Small panicked pupils
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(84, 106, 9, 0, Math.PI * 2);
    ctx.arc(172, 106, 9, 0, Math.PI * 2);
    ctx.fill();

    // Worried raised brows
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(56, 68);
    ctx.lineTo(104, 54);
    ctx.moveTo(200, 68);
    ctx.lineTo(152, 54);
    ctx.stroke();

    // Trembling open mouth
    ctx.fillStyle = '#7F1D1D';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.roundRect(84, 154, 88, 42, 18);
    ctx.fill();
    ctx.stroke();

    // Upper teeth
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(94, 158, 68, 12);

    // Blue anime/Roblox sweat drop
    ctx.fillStyle = '#38BDF8';
    ctx.strokeStyle = '#0369A1';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(216, 46);
    ctx.quadraticCurveTo(234, 78, 216, 90);
    ctx.quadraticCurveTo(198, 78, 216, 46);
    ctx.fill();
    ctx.stroke();
  } else if (emotion === 'shocked') {
    // Giant saucer eyes
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(84, 104, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(172, 104, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.arc(84, 104, 8, 0, Math.PI * 2);
    ctx.arc(172, 104, 8, 0, Math.PI * 2);
    ctx.fill();

    // High arched brows
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(84, 72, 24, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(172, 72, 24, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();

    // Big O shocked mouth
    ctx.fillStyle = '#450A0A';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.ellipse(128, 178, 30, 36, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (emotion === 'evil') {
    // Classic Roblox sinister eyes
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(86, 110, 15, 20, 0, 0, Math.PI * 2);
    ctx.ellipse(170, 110, 15, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#EF4444';
    ctx.beginPath();
    ctx.arc(86, 110, 6, 0, Math.PI * 2);
    ctx.arc(170, 110, 6, 0, Math.PI * 2);
    ctx.fill();

    // Steep V angry brows
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(56, 72);
    ctx.lineTo(112, 98);
    ctx.moveTo(200, 72);
    ctx.lineTo(144, 98);
    ctx.stroke();

    // Sinister smirk with white teeth
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.moveTo(74, 158);
    ctx.quadraticCurveTo(128, 208, 182, 152);
    ctx.quadraticCurveTo(128, 170, 74, 158);
    ctx.fill();
    ctx.stroke();
  } else {
    // Classic iconic Roblox friendly face (two crisp oval black eyes + smile)
    ctx.fillStyle = '#111827';
    ctx.beginPath();
    ctx.ellipse(88, 104, 14, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(168, 104, 14, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Classic glossy eye shine
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(93, 95, 5, 0, Math.PI * 2);
    ctx.arc(173, 95, 5, 0, Math.PI * 2);
    ctx.fill();

    // Iconic curved Roblox smile
    ctx.strokeStyle = '#111827';
    ctx.lineWidth = 11;
    ctx.beginPath();
    ctx.arc(128, 134, 48, Math.PI * 0.16, Math.PI * 0.84);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a tiled Roblox stud plastic texture for torsos and blocky parts.
 */
function createStudTexture(baseColor = '#2563EB', repeatX = 2, repeatY = 2) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle plastic border grid
  ctx.strokeStyle = 'rgba(0,0,0,0.16)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 124, 124);

  // Raised Roblox circular stud in center
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.arc(67, 68, 30, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = baseColor;
  ctx.beginPath();
  ctx.arc(64, 64, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.34)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 64, 26, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(0,0,0,0.24)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 64, 27, 0, Math.PI * 0.95);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Automatic anti-monotony per-episode skin palettes for Roblox protagonists.
 * Ensures two consecutive episodes never share the exact same outfit/accessory.
 */
export const ROBLOX_HERO_SKINS = [
  { torsoColor: '#2563EB', legColor: '#16A34A', accessory: 'cap' },        // Classic Blue + Red Cap
  { torsoColor: '#0D9488', legColor: '#1E293B', accessory: 'headphones' }, // Cyber Teal + Headphones
  { torsoColor: '#DC2626', legColor: '#0F172A', accessory: 'visor' },      // Crimson + Neon Visor
  { torsoColor: '#7C3AED', legColor: '#1D4ED8', accessory: 'hair' },       // Royal Purple + Blocky Hair
  { torsoColor: '#EA580C', legColor: '#1E3A8A', accessory: 'cap' },        // Bright Orange + Cap
  { torsoColor: '#16A34A', legColor: '#334155', accessory: 'visor' },      // Emerald + Visor
  { torsoColor: '#DB2777', legColor: '#1E293B', accessory: 'headphones' }, // Magenta + Headphones
  { torsoColor: '#0284C7', legColor: '#065F46', accessory: 'hair' },       // Sky Blue + Hair
];

export function getRobloxHeroSkin(episodeNumber = 1) {
  const idx = Math.max(0, Number(episodeNumber || 1) - 1) % ROBLOX_HERO_SKINS.length;
  return ROBLOX_HERO_SKINS[idx];
}

/**
 * Classic blocky 3D Roblox R6 Avatar rendered with real Three.js geometries.
 * All animation is deterministic via Remotion's useCurrentFrame().
 */
export const RobloxAvatar3D = ({
  position = [0, 0, 0],
  rotationY = 0,
  scale = 1,
  emotion = 'normal',
  action = 'idle',
  headColor = '#FACC15',
  torsoColor = '#2563EB',
  armColor = null,
  legColor = '#16A34A',
  accessory = 'none',
  actorIndex = 0,
  turnToCamera = false,
  episodeNumber = 1,
  autoRotateSkin = false,
}) => {
  const frame = useCurrentFrame();
  const skinOverride = autoRotateSkin ? getRobloxHeroSkin(episodeNumber) : null;
  const effectiveTorsoColor = skinOverride ? skinOverride.torsoColor : torsoColor;
  const effectiveLegColor = skinOverride ? skinOverride.legColor : legColor;
  const effectiveAccessory = skinOverride ? skinOverride.accessory : accessory;
  const effectiveArmColor = armColor || headColor;
  const phase = actorIndex * 1.7;

  const faceTexture = useMemo(
    () => createRobloxFaceTexture(emotion, headColor),
    [emotion, headColor]
  );
  const torsoStudTexture = useMemo(
    () => createStudTexture(effectiveTorsoColor, 2, 2),
    [effectiveTorsoColor]
  );

  // Deterministic frame-based R6 limb animation
  let leftLegX = 0;
  let rightLegX = 0;
  let leftArmX = 0;
  let rightArmX = 0;
  let leftArmZ = 0.06;
  let rightArmZ = -0.06;
  let bodyY = 0;
  let bodyTiltX = 0;
  let headTiltZ = 0;
  let headNodX = 0;
  let dynamicRotY = rotationY;

  if (action === 'walking') {
    const swing = Math.sin(frame * 0.25 + phase);
    leftLegX = swing * 0.68;
    rightLegX = -swing * 0.68;
    leftArmX = -swing * 0.62;
    rightArmX = swing * 0.62;
    bodyY = Math.abs(swing) * 0.16;
    bodyTiltX = 0.06;
  } else if (action === 'running') {
    const swing = Math.sin(frame * 0.42 + phase);
    leftLegX = swing * 0.98;
    rightLegX = -swing * 0.98;
    leftArmX = -swing * 0.95;
    rightArmX = swing * 0.95;
    bodyY = Math.abs(swing) * 0.28;
    bodyTiltX = 0.2;
  } else if (action === 'jumping') {
    const hop = Math.abs(Math.sin(frame * 0.24 + phase));
    bodyY = hop * 1.25;
    leftArmX = -1.6 - hop * 0.7;
    rightArmX = -1.6 - hop * 0.7;
    leftArmZ = 0.28;
    rightArmZ = -0.28;
    leftLegX = hop * 0.35;
    rightLegX = -hop * 0.35;
  } else if (action === 'panicking') {
    const shake = Math.sin(frame * 0.65 + phase);
    leftArmX = -2.45 + shake * 0.42;
    rightArmX = -2.45 - shake * 0.42;
    leftArmZ = 0.32;
    rightArmZ = -0.32;
    leftLegX = shake * 0.32;
    rightLegX = -shake * 0.32;
    bodyY = Math.abs(shake) * 0.18;
    headTiltZ = shake * 0.14;
  } else if (action === 'floating') {
    // Zero-G space floating / spaghettification drift!
    const drift = Math.sin(frame * 0.12 + phase);
    bodyY = 0.85 + drift * 0.55;
    bodyTiltX = Math.sin(frame * 0.09 + phase) * 0.35;
    leftArmX = -1.1 + drift * 0.4;
    rightArmX = -1.4 - drift * 0.4;
    leftArmZ = 0.45;
    rightArmZ = -0.45;
    leftLegX = 0.35 + drift * 0.25;
    rightLegX = -0.35 - drift * 0.25;
  } else if (action === 'pointing') {
    const bob = Math.sin(frame * 0.18 + phase);
    rightArmX = -1.45 + bob * 0.1;
    leftArmX = 0.2;
    bodyY = Math.abs(bob) * 0.06;
    headNodX = -0.05;
  } else {
    // idle
    const breathe = Math.sin(frame * 0.14 + phase);
    bodyY = breathe * 0.05;
    leftArmX = breathe * 0.08;
    rightArmX = -breathe * 0.08;
    headTiltZ = Math.sin(frame * 0.08 + phase) * 0.05;
  }

  if (turnToCamera) {
    dynamicRotY = rotationY + Math.sin(frame * 0.07 + phase) * 0.18;
  }

  const headPlainMat = useMemo(
    () => new THREE.MeshStandardMaterial({ color: headColor, roughness: 0.38, metalness: 0.05 }),
    [headColor]
  );
  const headFaceMat = useMemo(
    () => new THREE.MeshStandardMaterial({ map: faceTexture, roughness: 0.32, metalness: 0.05 }),
    [faceTexture]
  );

  // BoxGeometry face order: +X, -X, +Y, -Y, +Z (front!), -Z (back)
  const headMaterials = useMemo(
    () => [headPlainMat, headPlainMat, headPlainMat, headPlainMat, headFaceMat, headPlainMat],
    [headPlainMat, headFaceMat]
  );

  return (
    <group position={[position[0], position[1] + bodyY, position[2]]} rotation={[bodyTiltX, dynamicRotY, 0]} scale={scale}>
      {/* LEFT LEG (hip pivot at y=2.0) */}
      <group position={[-0.51, 2.0, 0]} rotation={[leftLegX, 0, 0]}>
        <mesh position={[0, -1.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.94, 2.0, 0.96]} />
          <meshStandardMaterial color={effectiveLegColor} roughness={0.42} metalness={0.04} />
        </mesh>
      </group>

      {/* RIGHT LEG (hip pivot at y=2.0) */}
      <group position={[0.51, 2.0, 0]} rotation={[rightLegX, 0, 0]}>
        <mesh position={[0, -1.0, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.94, 2.0, 0.96]} />
          <meshStandardMaterial color={effectiveLegColor} roughness={0.42} metalness={0.04} />
        </mesh>
      </group>

      {/* TORSO (blocky classic Roblox stud torso) */}
      <mesh position={[0, 3.0, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.0, 2.0, 1.02]} />
        <meshStandardMaterial map={torsoStudTexture} roughness={0.38} metalness={0.06} />
      </mesh>

      {/* Optional lab coat lapels for scientist NPC */}
      {effectiveAccessory === 'labcoat' && (
        <group position={[0, 3.0, 0.53]}>
          <mesh position={[-0.45, 0, 0]}>
            <boxGeometry args={[0.75, 1.94, 0.08]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
          </mesh>
          <mesh position={[0.45, 0, 0]}>
            <boxGeometry args={[0.75, 1.94, 0.08]} />
            <meshStandardMaterial color="#F8FAFC" roughness={0.4} />
          </mesh>
          <mesh position={[0.45, 0.45, 0.06]}>
            <boxGeometry args={[0.36, 0.24, 0.04]} />
            <meshStandardMaterial color="#38BDF8" emissive="#0284C7" emissiveIntensity={0.4} />
          </mesh>
        </group>
      )}

      {/* LEFT ARM (shoulder pivot at y=3.92) */}
      <group position={[-1.48, 3.92, 0]} rotation={[leftArmX, 0, leftArmZ]}>
        <mesh position={[0, -0.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 1.96, 0.94]} />
          <meshStandardMaterial color={effectiveArmColor} roughness={0.38} metalness={0.05} />
        </mesh>
      </group>

      {/* RIGHT ARM (shoulder pivot at y=3.92) */}
      <group position={[1.48, 3.92, 0]} rotation={[rightArmX, 0, rightArmZ]}>
        <mesh position={[0, -0.92, 0]} castShadow receiveShadow>
          <boxGeometry args={[0.9, 1.96, 0.94]} />
          <meshStandardMaterial color={effectiveArmColor} roughness={0.38} metalness={0.05} />
        </mesh>
      </group>

      {/* HEAD (classic yellow blocky Roblox head + top stud + dynamic canvas face) */}
      <group position={[0, 4.62, 0]} rotation={[headNodX, 0, headTiltZ]}>
        <mesh material={headMaterials} castShadow receiveShadow>
          <boxGeometry args={[1.24, 1.18, 1.18]} />
        </mesh>
        {/* Top plastic neck/head stud */}
        <mesh position={[0, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.34, 0.34, 0.14, 18]} />
          <meshStandardMaterial color={headColor} roughness={0.35} />
        </mesh>

        {/* ACCESSORY: Blocky Baseball Cap */}
        {effectiveAccessory === 'cap' && (
          <group position={[0, 0.56, 0]}>
            <mesh position={[0, 0.14, 0]} castShadow>
              <boxGeometry args={[1.34, 0.44, 1.28]} />
              <meshStandardMaterial color="#DC2626" roughness={0.35} />
            </mesh>
            <mesh position={[0, -0.02, 0.72]} castShadow>
              <boxGeometry args={[1.32, 0.12, 0.62]} />
              <meshStandardMaterial color="#B91C1C" roughness={0.35} />
            </mesh>
          </group>
        )}

        {/* ACCESSORY: Blocky Roblox Hair */}
        {effectiveAccessory === 'hair' && (
          <group>
            <mesh position={[0, 0.62, -0.04]} castShadow>
              <boxGeometry args={[1.38, 0.38, 1.32]} />
              <meshStandardMaterial color="#451A03" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0.12, -0.58]} castShadow>
              <boxGeometry args={[1.36, 0.96, 0.24]} />
              <meshStandardMaterial color="#451A03" roughness={0.5} />
            </mesh>
            <mesh position={[-0.36, 0.44, 0.56]} castShadow>
              <boxGeometry args={[0.56, 0.26, 0.2]} />
              <meshStandardMaterial color="#451A03" roughness={0.5} />
            </mesh>
          </group>
        )}

        {/* ACCESSORY: Sci-Fi Neon Visor */}
        {effectiveAccessory === 'visor' && (
          <mesh position={[0, 0.1, 0.63]}>
            <boxGeometry args={[1.18, 0.32, 0.12]} />
            <meshStandardMaterial color="#38BDF8" emissive="#0EA5E9" emissiveIntensity={0.9} roughness={0.15} metalness={0.6} />
          </mesh>
        )}

        {/* ACCESSORY: Blocky Demon/Bully Horns */}
        {effectiveAccessory === 'horns' && (
          <group>
            <mesh position={[-0.46, 0.78, 0.05]} rotation={[0, 0, 0.32]} castShadow>
              <boxGeometry args={[0.24, 0.58, 0.24]} />
              <meshStandardMaterial color="#991B1B" emissive="#DC2626" emissiveIntensity={0.35} />
            </mesh>
            <mesh position={[0.46, 0.78, 0.05]} rotation={[0, 0, -0.32]} castShadow>
              <boxGeometry args={[0.24, 0.58, 0.24]} />
              <meshStandardMaterial color="#991B1B" emissive="#DC2626" emissiveIntensity={0.35} />
            </mesh>
          </group>
        )}

        {/* ACCESSORY: Blocky Gaming Headphones */}
        {effectiveAccessory === 'headphones' && (
          <group>
            <mesh position={[0, 0.7, 0]}>
              <boxGeometry args={[1.44, 0.16, 0.26]} />
              <meshStandardMaterial color="#1E293B" roughness={0.35} />
            </mesh>
            <mesh position={[-0.72, 0.08, 0]}>
              <boxGeometry args={[0.24, 0.62, 0.52]} />
              <meshStandardMaterial color="#22C55E" emissive="#16A34A" emissiveIntensity={0.45} />
            </mesh>
            <mesh position={[0.72, 0.08, 0]}>
              <boxGeometry args={[0.24, 0.62, 0.52]} />
              <meshStandardMaterial color="#22C55E" emissive="#16A34A" emissiveIntensity={0.45} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};
