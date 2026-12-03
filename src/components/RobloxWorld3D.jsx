import React, { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Generates an iconic tiled Roblox baseplate stud texture.
 */
function createBaseplateTexture(color = '#64748B', repeat = 24) {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle tile edge
  ctx.strokeStyle = 'rgba(0,0,0,0.18)';
  ctx.lineWidth = 3;
  ctx.strokeRect(1.5, 1.5, 125, 125);

  // Raised circular stud
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.beginPath();
  ctx.arc(67, 68, 28, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(64, 64, 26, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(64, 64, 24, Math.PI * 0.9, Math.PI * 1.9);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a dynamic green classroom chalkboard texture matching the CURRENT episode!
 */
function createChalkboardTexture(episodeNumber = 1, worldRule = '', metrics = []) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#14532D';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = 'rgba(255,255,255,0.12)';
  ctx.lineWidth = 3;
  for (let y = 36; y < 240; y += 44) {
    ctx.beginPath();
    ctx.moveTo(20, y);
    ctx.lineTo(492, y);
    ctx.stroke();
  }

  const epTag = `SIMULACIÓN #${String(episodeNumber || 1).padStart(2, '0')}`;
  const topicLine = String(worldRule || 'EXPERIMENTO EXTREMO').slice(0, 26);
  const metricLine = Array.isArray(metrics) && metrics.length > 0
    ? metrics.map((m) => `${m.label}: ${m.value}`).join('  ·  ').slice(0, 32)
    : 'DATOS EN TIEMPO REAL';

  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.font = 'bold 34px Consolas, monospace';
  ctx.fillText(epTag, 32, 68);
  ctx.font = 'bold 24px Consolas, monospace';
  ctx.fillStyle = '#FDE047';
  ctx.fillText(topicLine, 32, 126);
  ctx.fillStyle = 'rgba(255,255,255,0.86)';
  ctx.font = 'bold 22px Consolas, monospace';
  ctx.fillText(metricLine, 32, 180);
  ctx.fillStyle = '#FCA5A5';
  ctx.font = 'bold 24px Consolas, monospace';
  ctx.fillText('¡ALERTA CIENTÍFICA!', 32, 228);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Generates a glowing building window grid texture for Roblox City towers.
 */
function createBuildingWindowsTexture(baseColor = '#2563EB', windowColor = '#FEF08A') {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, 256, 512);

  for (let row = 0; row < 6; row++) {
    for (let col = 0; col < 3; col++) {
      const x = 22 + col * 76;
      const y = 26 + row * 78;
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(x - 4, y - 4, 62, 54);
      ctx.fillStyle = (row + col) % 4 === 0 ? '#38BDF8' : windowColor;
      ctx.fillRect(x, y, 54, 46);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

const BlockyTree = ({ position = [0, 0, 0], scale = 1 }) => (
  <group position={position} scale={scale}>
    <mesh position={[0, 1.5, 0]} castShadow receiveShadow>
      <boxGeometry args={[1.0, 3.0, 1.0]} />
      <meshStandardMaterial color="#78350F" roughness={0.7} />
    </mesh>
    <mesh position={[0, 3.7, 0]} castShadow receiveShadow>
      <boxGeometry args={[3.2, 2.2, 3.2]} />
      <meshStandardMaterial color="#16A34A" roughness={0.45} />
    </mesh>
    <mesh position={[0, 5.2, 0]} castShadow receiveShadow>
      <boxGeometry args={[2.1, 1.4, 2.1]} />
      <meshStandardMaterial color="#22C55E" roughness={0.45} />
    </mesh>
  </group>
);

const BlockyBuilding = ({ position = [0, 0, 0], width = 5, height = 14, depth = 5, color = '#2563EB', danger = false }) => {
  const tex = useMemo(
    () => createBuildingWindowsTexture(color, danger ? '#FCA5A5' : '#FEF08A'),
    [color, danger]
  );
  return (
    <group position={position}>
      <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[width, height, depth]} />
        <meshStandardMaterial map={tex} roughness={0.4} />
      </mesh>
      {/* Roof parapet */}
      <mesh position={[0, height + 0.35, 0]}>
        <boxGeometry args={[width + 0.4, 0.7, depth + 0.4]} />
        <meshStandardMaterial color="#1E293B" roughness={0.5} />
      </mesh>
    </group>
  );
};

const ROBLOX_LIGHTING_THEMES = [
  { keyColor: '#FFFBEB', rimColor: '#7DD3FC', citySky: '#38BDF8', sunPos: [12, 22, 16] }, // Bright Noon
  { keyColor: '#FFEDD5', rimColor: '#F472B6', citySky: '#FB923C', sunPos: [-14, 18, 14] }, // Golden Sunset
  { keyColor: '#E0F2FE', rimColor: '#A78BFA', citySky: '#6366F1', sunPos: [10, 20, -12] }, // Cyber Twilight
  { keyColor: '#FEF9C3', rimColor: '#34D399', citySky: '#0EA5E9', sunPos: [16, 24, 10] }, // Crisp Morning
  { keyColor: '#FCE7F3', rimColor: '#38BDF8', citySky: '#2563EB', sunPos: [-12, 22, 16] }, // Vivid Arcade
  { keyColor: '#ECFCCB', rimColor: '#FACC15', citySky: '#0284C7', sunPos: [14, 19, 14] }, // Tropical Daylight
];

/**
 * 8 Distinct 3D Blocky Roblox Worlds:
 * - 'roblox-city': gray stud baseplate, colorful blocky buildings, cubic trees, clouds
 * - 'roblox-school': classroom with cubic desks, dynamic chalkboard, locker hallway
 * - 'roblox-lab': glowing containment tubes, giant red floor button, metallic blast doors
 * - 'roblox-house': cubic room with bed, desk, glowing PC monitor, sky/night window
 * - 'roblox-space': cosmic starfield, floating stud station deck, black hole / giant sun / asteroid + zero-G cubes
 * - 'roblox-ocean': animated turquoise Roblox water, pier deck, towering 3D tsunami wall
 * - 'roblox-disaster': cracked ground with magma fissures, flying blocky cars/debris streaking across 3D space
 * - 'roblox-nature': green stud hills (or withered/frozen in danger), blocky forest, flowers & buzzing bees
 */
export const RobloxWorld3D = ({
  env = 'roblox-city',
  mood = 'curious',
  localFrame = 0,
  episodeNumber = 1,
  worldRule = '',
  metrics = [],
  worldProp = 'blackhole',
}) => {
  const isDanger = mood === 'twist';
  const isTension = mood === 'tension';
  const lightTheme = ROBLOX_LIGHTING_THEMES[Math.max(0, Number(episodeNumber || 1) - 1) % ROBLOX_LIGHTING_THEMES.length];

  const grayStudTex = useMemo(() => createBaseplateTexture('#64748B', 26), []);
  const tanStudTex = useMemo(() => createBaseplateTexture('#D6C5A3', 20), []);
  const metalStudTex = useMemo(() => createBaseplateTexture('#475569', 22), []);
  const woodStudTex = useMemo(() => createBaseplateTexture('#B47B46', 16), []);
  const grassStudTex = useMemo(() => createBaseplateTexture(isDanger ? '#92400E' : '#22C55E', 24), [isDanger]);
  const spaceStudTex = useMemo(() => createBaseplateTexture('#334155', 14), []);
  const metricKey = JSON.stringify(metrics || []);
  const chalkTex = useMemo(
    () => createChalkboardTexture(episodeNumber, worldRule, metrics),
    [episodeNumber, worldRule, metricKey]
  );

  const skyColor =
    env === 'roblox-space'
      ? (isDanger ? '#12041E' : '#030712')
      : env === 'roblox-ocean'
        ? (isDanger ? '#1E293B' : '#0EA5E9')
        : env === 'roblox-disaster'
          ? (isDanger ? '#450A0A' : '#7C2D12')
          : env === 'roblox-nature'
            ? (isDanger ? '#78350F' : isTension ? '#64748B' : '#38BDF8')
            : env === 'roblox-lab'
              ? (isDanger ? '#2A0810' : '#0B1324')
              : env === 'roblox-school'
                ? (isDanger ? '#2C1018' : '#1E293B')
                : env === 'roblox-house'
                  ? (isDanger ? '#240B1A' : '#1E3A5F')
                  : isDanger
                    ? '#7F1D1D'
                    : isTension
                      ? '#1E3A8A'
                      : lightTheme.citySky;

  const pulse = 0.75 + 0.35 * Math.sin(localFrame * 0.25);

  return (
    <group>
      {/* Sky background & atmospheric depth */}
      <color attach="background" args={[skyColor]} />
      <fog attach="fog" args={[skyColor, 26, 68]} />

      {/* Crisp toy-like Roblox lighting rig (rotates color temperature per episode) */}
      <hemisphereLight
        args={[isDanger ? '#FCA5A5' : '#E0F2FE', isDanger ? '#450A0A' : '#334155', isDanger ? 0.95 : 1.15]}
      />
      <ambientLight intensity={isDanger ? 0.45 : 0.65} />
      <directionalLight
        position={lightTheme.sunPos}
        intensity={isDanger ? 1.55 : 1.85}
        color={isDanger ? '#FECACA' : lightTheme.keyColor}
        castShadow
      />
      <directionalLight
        position={[-10, 12, -8]}
        intensity={0.68}
        color={isDanger ? '#EF4444' : lightTheme.rimColor}
      />

      {/* ==================== 1. ROBLOX CITY ==================== */}
      {env === 'roblox-city' && (
        <group>
          {/* Iconic gray Roblox stud baseplate */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <planeGeometry args={[90, 90]} />
            <meshStandardMaterial map={grayStudTex} roughness={0.55} />
          </mesh>

          {/* Asphalt street + yellow road stripes */}
          <mesh position={[0, 0.03, 1.2]} receiveShadow>
            <boxGeometry args={[90, 0.06, 9.0]} />
            <meshStandardMaterial color="#1E293B" roughness={0.8} />
          </mesh>
          {[-18, -12, -6, 0, 6, 12, 18].map((x) => (
            <mesh key={x} position={[x, 0.07, 1.2]}>
              <boxGeometry args={[3.2, 0.04, 0.42]} />
              <meshStandardMaterial color="#FACC15" emissive="#CA8A04" emissiveIntensity={0.25} />
            </mesh>
          ))}

          {/* Raised curbs / sidewalks */}
          <mesh position={[0, 0.14, -4.6]} receiveShadow>
            <boxGeometry args={[90, 0.28, 3.0]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
          </mesh>

          {/* Colorful blocky Roblox buildings */}
          <BlockyBuilding position={[-11.5, 0, -10.5]} width={6} height={16} depth={6} color="#EF4444" danger={isDanger} />
          <BlockyBuilding position={[-4.5, 0, -11.5]} width={6.2} height={22} depth={6} color="#2563EB" danger={isDanger} />
          <BlockyBuilding position={[3.2, 0, -10.8]} width={6.5} height={18} depth={6} color="#F59E0B" danger={isDanger} />
          <BlockyBuilding position={[10.8, 0, -10.2]} width={6} height={24} depth={6} color="#10B981" danger={isDanger} />
          <BlockyBuilding position={[-15.5, 0, -4.5]} width={5.5} height={13} depth={5.5} color="#8B5CF6" danger={isDanger} />
          <BlockyBuilding position={[15.5, 0, -4.5]} width={5.5} height={14} depth={5.5} color="#EC4899" danger={isDanger} />

          {/* Cubic Roblox Trees */}
          <BlockyTree position={[-7.2, 0, -4.2]} scale={0.95} />
          <BlockyTree position={[7.6, 0, -4.4]} scale={1.05} />
          <BlockyTree position={[13.2, 0, 6.2]} scale={0.9} />

          {/* Streetlamp with glowing cube bulb */}
          {[-4.2, 4.8].map((x) => (
            <group key={x} position={[x, 0, -3.5]}>
              <mesh position={[0, 3.5, 0]} castShadow>
                <boxGeometry args={[0.32, 7.0, 0.32]} />
                <meshStandardMaterial color="#334155" roughness={0.4} />
              </mesh>
              <mesh position={[0, 7.0, 0.7]}>
                <boxGeometry args={[0.3, 0.26, 1.5]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
              <mesh position={[0, 6.72, 1.2]}>
                <boxGeometry args={[0.68, 0.45, 0.68]} />
                <meshStandardMaterial
                  color={isDanger ? '#EF4444' : '#FEF08A'}
                  emissive={isDanger ? '#DC2626' : '#FACC15'}
                  emissiveIntensity={1.2}
                />
              </mesh>
            </group>
          ))}

          {/* Floating Square Roblox Clouds (or crimson storm blocks in danger) */}
          {[
            [-9, 17, -14, 5.2, 1.6],
            [2, 19.5, -16, 6.4, 1.8],
            [11, 16.5, -13, 4.8, 1.5],
          ].map(([cx, cy, cz, w, h], idx) => (
            <mesh key={idx} position={[cx + Math.sin(localFrame * 0.02 + idx) * 0.9, cy, cz]}>
              <boxGeometry args={[w, h, 2.4]} />
              <meshStandardMaterial
                color={isDanger ? '#991B1B' : '#FFFFFF'}
                emissive={isDanger ? '#7F1D1D' : '#E0F2FE'}
                emissiveIntensity={0.25}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* ==================== 2. ROBLOX SCHOOL ==================== */}
      {env === 'roblox-school' && (
        <group>
          {/* Classroom tiled stud floor */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <planeGeometry args={[46, 46]} />
            <meshStandardMaterial map={tanStudTex} roughness={0.5} />
          </mesh>

          {/* Back Classroom Wall */}
          <mesh position={[0, 6.5, -7.2]} receiveShadow>
            <boxGeometry args={[28, 13, 0.8]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.6} />
          </mesh>
          {/* Wainscoting stripe */}
          <mesh position={[0, 1.6, -6.75]}>
            <boxGeometry args={[28, 3.2, 0.16]} />
            <meshStandardMaterial color="#3B82F6" roughness={0.5} />
          </mesh>

          {/* Left Hallway Wall with Classic Colored Lockers */}
          <mesh position={[-9.2, 6.5, 0]} receiveShadow>
            <boxGeometry args={[0.8, 13, 24]} />
            <meshStandardMaterial color="#CBD5E1" roughness={0.6} />
          </mesh>
          {[-4.5, -2.5, -0.5, 1.5, 3.5].map((z, idx) => (
            <group key={z} position={[-8.1, 0, z]}>
              <mesh position={[0, 2.8, 0]} castShadow receiveShadow>
                <boxGeometry args={[1.4, 5.6, 1.85]} />
                <meshStandardMaterial color={idx % 2 === 0 ? '#2563EB' : '#1D4ED8'} roughness={0.35} />
              </mesh>
              {/* Locker handle & vents */}
              <mesh position={[0.74, 3.0, 0.55]}>
                <boxGeometry args={[0.12, 0.5, 0.14]} />
                <meshStandardMaterial color="#E2E8F0" />
              </mesh>
              <mesh position={[0.73, 4.6, 0]}>
                <boxGeometry args={[0.08, 0.6, 1.1]} />
                <meshStandardMaterial color="#0F172A" />
              </mesh>
            </group>
          ))}

          {/* Right Classroom Wall with Big Windows */}
          <mesh position={[9.2, 6.5, 0]} receiveShadow>
            <boxGeometry args={[0.8, 13, 24]} />
            <meshStandardMaterial color="#E2E8F0" roughness={0.6} />
          </mesh>
          {[-3, 1.5].map((z) => (
            <mesh key={z} position={[8.72, 5.5, z]}>
              <boxGeometry args={[0.16, 4.2, 3.2]} />
              <meshStandardMaterial
                color={isDanger ? '#EF4444' : '#7DD3FC'}
                emissive={isDanger ? '#B91C1C' : '#38BDF8'}
                emissiveIntensity={0.6}
              />
            </mesh>
          ))}

          {/* Iconic Green Chalkboard with Wood Frame */}
          <group position={[0.5, 5.4, -6.65]}>
            <mesh>
              <boxGeometry args={[9.4, 4.4, 0.22]} />
              <meshStandardMaterial color="#92400E" roughness={0.6} />
            </mesh>
            <mesh position={[0, 0, 0.14]}>
              <boxGeometry args={[8.8, 3.8, 0.08]} />
              <meshStandardMaterial map={chalkTex} roughness={0.7} />
            </mesh>
          </group>

          {/* Cubic Student Desks & Chairs */}
          {[
            [-3.8, -2.5],
            [3.8, -2.5],
            [-4.2, 2.2],
            [4.2, 2.2],
          ].map(([dx, dz], idx) => (
            <group key={idx} position={[dx, 0, dz]}>
              {/* Desk top */}
              <mesh position={[0, 1.85, 0]} castShadow receiveShadow>
                <boxGeometry args={[2.5, 0.28, 1.6]} />
                <meshStandardMaterial color="#D97706" roughness={0.5} />
              </mesh>
              {/* Desk frame */}
              <mesh position={[-1.05, 0.9, -0.6]}>
                <boxGeometry args={[0.18, 1.8, 0.18]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
              <mesh position={[1.05, 0.9, -0.6]}>
                <boxGeometry args={[0.18, 1.8, 0.18]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
              <mesh position={[-1.05, 0.9, 0.6]}>
                <boxGeometry args={[0.18, 1.8, 0.18]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
              <mesh position={[1.05, 0.9, 0.6]}>
                <boxGeometry args={[0.18, 1.8, 0.18]} />
                <meshStandardMaterial color="#334155" />
              </mesh>
              {/* Blocky blue chair */}
              <mesh position={[0, 1.0, 1.15]} castShadow>
                <boxGeometry args={[1.2, 0.2, 1.1]} />
                <meshStandardMaterial color="#2563EB" />
              </mesh>
              <mesh position={[0, 1.8, 1.62]} castShadow>
                <boxGeometry args={[1.2, 1.4, 0.2]} />
                <meshStandardMaterial color="#1D4ED8" />
              </mesh>
            </group>
          ))}

          {/* Ceiling Light Blocks */}
          {[-3.5, 3.5].map((x) => (
            <mesh key={x} position={[x, 11.4, -1.5]}>
              <boxGeometry args={[3.4, 0.3, 1.2]} />
              <meshStandardMaterial color="#FFFFFF" emissive={isDanger ? '#EF4444' : '#E0F2FE'} emissiveIntensity={1.1} />
            </mesh>
          ))}
        </group>
      )}

      {/* ==================== 3. ROBLOX LAB ==================== */}
      {env === 'roblox-lab' && (
        <group>
          {/* Metallic stud baseplate */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <planeGeometry args={[52, 52]} />
            <meshStandardMaterial map={metalStudTex} roughness={0.35} metalness={0.35} />
          </mesh>

          {/* Dark Industrial Lab Walls */}
          <mesh position={[0, 7, -8.5]} receiveShadow>
            <boxGeometry args={[30, 14, 1]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} metalness={0.25} />
          </mesh>
          <mesh position={[-11, 7, 0]} receiveShadow>
            <boxGeometry args={[1, 14, 26]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} />
          </mesh>
          <mesh position={[11, 7, 0]} receiveShadow>
            <boxGeometry args={[1, 14, 26]} />
            <meshStandardMaterial color="#1E293B" roughness={0.5} />
          </mesh>

          {/* Metallic Blast Doors Center Back */}
          <group position={[0, 4.2, -7.8]}>
            <mesh>
              <boxGeometry args={[6.4, 8.4, 0.5]} />
              <meshStandardMaterial color="#334155" roughness={0.35} metalness={0.55} />
            </mesh>
            <mesh position={[-1.5, 0, 0.3]}>
              <boxGeometry args={[2.8, 7.6, 0.25]} />
              <meshStandardMaterial color="#64748B" roughness={0.3} metalness={0.6} />
            </mesh>
            <mesh position={[1.5, 0, 0.3]}>
              <boxGeometry args={[2.8, 7.6, 0.25]} />
              <meshStandardMaterial color="#64748B" roughness={0.3} metalness={0.6} />
            </mesh>
            {/* Warning beacon above blast doors */}
            <mesh position={[0, 4.7, 0.4]}>
              <boxGeometry args={[2.2, 0.75, 0.5]} />
              <meshStandardMaterial
                color={isDanger ? '#EF4444' : '#FACC15'}
                emissive={isDanger ? '#EF4444' : '#F59E0B'}
                emissiveIntensity={pulse * 1.4}
              />
            </mesh>
          </group>

          {/* 4 Glowing Sci-Fi Containment Tubes */}
          {[
            [-6.4, -5.6],
            [6.4, -5.6],
            [-7.6, 0.2],
            [7.6, 0.2],
          ].map(([tx, tz], idx) => {
            const tubeColor = isDanger ? '#EF4444' : idx % 2 === 0 ? '#22D3EE' : '#4ADE80';
            return (
              <group key={idx} position={[tx, 0, tz]}>
                {/* Base pedestal */}
                <mesh position={[0, 0.5, 0]} castShadow>
                  <cylinderGeometry args={[1.45, 1.65, 1.0, 12]} />
                  <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.3} />
                </mesh>
                {/* Glowing plasma core */}
                <mesh position={[0, 4.2, 0]}>
                  <cylinderGeometry args={[0.95, 0.95, 6.4, 16]} />
                  <meshStandardMaterial
                    color={tubeColor}
                    emissive={tubeColor}
                    emissiveIntensity={0.85 * pulse}
                    transparent
                    opacity={0.82}
                  />
                </mesh>
                {/* Top metallic cap */}
                <mesh position={[0, 7.7, 0]}>
                  <cylinderGeometry args={[1.55, 1.45, 0.9, 12]} />
                  <meshStandardMaterial color="#334155" metalness={0.5} roughness={0.3} />
                </mesh>
              </group>
            );
          })}

          {/* GIANT RED FLOOR BUTTON (iconic Roblox obby / lab prop!) */}
          <group position={[0, 0, 3.6]}>
            <mesh position={[0, 0.28, 0]} receiveShadow>
              <cylinderGeometry args={[2.2, 2.5, 0.56, 16]} />
              <meshStandardMaterial color="#1E293B" metalness={0.4} roughness={0.4} />
            </mesh>
            <mesh position={[0, 0.65, 0]} castShadow>
              <cylinderGeometry args={[1.65, 1.75, 0.45, 16]} />
              <meshStandardMaterial
                color="#EF4444"
                emissive="#DC2626"
                emissiveIntensity={0.75 * pulse}
                roughness={0.22}
              />
            </mesh>
          </group>

          {/* Glowing Neon Wall Strips */}
          {[-10.4, 10.4].map((x) => (
            <mesh key={x} position={[x, 3.5, -1]}>
              <boxGeometry args={[0.2, 0.35, 18]} />
              <meshStandardMaterial
                color={isDanger ? '#EF4444' : '#38BDF8'}
                emissive={isDanger ? '#EF4444' : '#0EA5E9'}
                emissiveIntensity={1.2}
              />
            </mesh>
          ))}
        </group>
      )}

      {/* ==================== 4. ROBLOX HOUSE ==================== */}
      {env === 'roblox-house' && (
        <group>
          {/* Warm wood stud floor */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <planeGeometry args={[42, 42]} />
            <meshStandardMaterial map={woodStudTex} roughness={0.55} />
          </mesh>

          {/* Cozy Blocky Walls */}
          <mesh position={[0, 6.2, -6.8]} receiveShadow>
            <boxGeometry args={[24, 12.4, 0.8]} />
            <meshStandardMaterial color="#93C5FD" roughness={0.6} />
          </mesh>
          <mesh position={[-8.2, 6.2, 0]} receiveShadow>
            <boxGeometry args={[0.8, 12.4, 20]} />
            <meshStandardMaterial color="#BFDBFE" roughness={0.6} />
          </mesh>
          <mesh position={[8.2, 6.2, 0]} receiveShadow>
            <boxGeometry args={[0.8, 12.4, 20]} />
            <meshStandardMaterial color="#BFDBFE" roughness={0.6} />
          </mesh>

          {/* Floor Rug */}
          <mesh position={[0, 0.05, 0.5]} receiveShadow>
            <boxGeometry args={[7.4, 0.08, 5.4]} />
            <meshStandardMaterial color="#2563EB" roughness={0.85} />
          </mesh>

          {/* Large Window showing Sky/Clouds or Danger Night */}
          <group position={[0, 6.0, -6.3]}>
            <mesh>
              <boxGeometry args={[6.4, 4.4, 0.25]} />
              <meshStandardMaterial color="#FFFFFF" roughness={0.4} />
            </mesh>
            <mesh position={[0, 0, 0.14]}>
              <boxGeometry args={[5.8, 3.8, 0.08]} />
              <meshStandardMaterial
                color={isDanger ? '#7F1D1D' : isTension ? '#1E3A8A' : '#38BDF8'}
                emissive={isDanger ? '#991B1B' : isTension ? '#1D4ED8' : '#0284C7'}
                emissiveIntensity={0.65}
              />
            </mesh>
            {/* Crossbar mullions */}
            <mesh position={[0, 0, 0.2]}>
              <boxGeometry args={[0.24, 3.9, 0.1]} />
              <meshStandardMaterial color="#FFFFFF" />
            </mesh>
            <mesh position={[0, 0, 0.2]}>
              <boxGeometry args={[5.9, 0.24, 0.1]} />
              <meshStandardMaterial color="#FFFFFF" />
            </mesh>
          </group>

          {/* Blocky Roblox Bed (left side) */}
          <group position={[-4.8, 0, -2.2]}>
            {/* Wood bed frame */}
            <mesh position={[0, 0.65, 0]} castShadow receiveShadow>
              <boxGeometry args={[3.4, 0.8, 5.6]} />
              <meshStandardMaterial color="#92400E" roughness={0.6} />
            </mesh>
            {/* Headboard */}
            <mesh position={[0, 1.75, -2.65]} castShadow>
              <boxGeometry args={[3.5, 2.2, 0.36]} />
              <meshStandardMaterial color="#78350F" roughness={0.6} />
            </mesh>
            {/* Mattress + Bright Red Blanket */}
            <mesh position={[0, 1.25, 0.4]} castShadow>
              <boxGeometry args={[3.15, 0.65, 4.2]} />
              <meshStandardMaterial color="#EF4444" roughness={0.5} />
            </mesh>
            {/* White Pillow */}
            <mesh position={[0, 1.38, -1.9]} castShadow>
              <boxGeometry args={[2.4, 0.55, 1.1]} />
              <meshStandardMaterial color="#F8FAFC" roughness={0.6} />
            </mesh>
          </group>

          {/* Blocky Gaming Desk + Glowing Monitor (right side) */}
          <group position={[4.8, 0, -3.4]}>
            <mesh position={[0, 2.0, 0]} castShadow receiveShadow>
              <boxGeometry args={[4.2, 0.32, 2.2]} />
              <meshStandardMaterial color="#475569" roughness={0.45} />
            </mesh>
            <mesh position={[-1.85, 1.0, 0]}>
              <boxGeometry args={[0.3, 2.0, 2.0]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
            <mesh position={[1.85, 1.0, 0]}>
              <boxGeometry args={[0.3, 2.0, 2.0]} />
              <meshStandardMaterial color="#1E293B" />
            </mesh>
            {/* Monitor Stand + Screen */}
            <mesh position={[0, 2.45, -0.35]}>
              <boxGeometry args={[0.45, 0.6, 0.3]} />
              <meshStandardMaterial color="#0F172A" />
            </mesh>
            <mesh position={[0, 3.45, -0.35]} castShadow>
              <boxGeometry args={[2.8, 1.7, 0.2]} />
              <meshStandardMaterial color="#0F172A" />
            </mesh>
            <mesh position={[0, 3.45, -0.22]}>
              <boxGeometry args={[2.55, 1.45, 0.06]} />
              <meshStandardMaterial
                color={isDanger ? '#EF4444' : '#38BDF8'}
                emissive={isDanger ? '#DC2626' : '#0EA5E9'}
                emissiveIntensity={0.95}
              />
            </mesh>
            {/* Keyboard */}
            <mesh position={[0, 2.22, 0.45]}>
              <boxGeometry args={[1.6, 0.1, 0.55]} />
              <meshStandardMaterial color="#1E293B" emissive="#22C55E" emissiveIntensity={0.3} />
            </mesh>
          </group>
        </group>
      )}

      {/* ==================== 5. ROBLOX SPACE (BLACK HOLE / SUN / PLANET / ZERO-G) ==================== */}
      {env === 'roblox-space' && (
        <group>
          {/* Floating Metallic Space Station Stud Platform */}
          <mesh position={[0, -0.35, 0]} receiveShadow>
            <boxGeometry args={[12, 0.7, 12]} />
            <meshStandardMaterial map={spaceStudTex} roughness={0.35} metalness={0.55} />
          </mesh>
          {/* Glowing Cyan/Red Edge Rails */}
          {[-5.8, 5.8].map((x) => (
            <mesh key={x} position={[x, 0.15, 0]}>
              <boxGeometry args={[0.35, 0.3, 12]} />
              <meshStandardMaterial
                color={isDanger ? '#EF4444' : '#38BDF8'}
                emissive={isDanger ? '#EF4444' : '#0EA5E9'}
                emissiveIntensity={1.5}
              />
            </mesh>
          ))}

          {/* Twinkling Blocky Starfield */}
          {[
            [-14, 15, -24], [-8, 19, -28], [0, 22, -30], [9, 18, -26], [15, 14, -22],
            [-12, 8, -22], [12, 9, -24], [-5, 13, -25], [6, 12, -27], [-16, 17, -26],
          ].map(([sx, sy, sz], idx) => (
            <mesh key={idx} position={[sx, sy, sz]}>
              <boxGeometry args={[0.45, 0.45, 0.45]} />
              <meshStandardMaterial color="#FFFFFF" emissive="#E0F2FE" emissiveIntensity={1.4 + 0.5 * Math.sin(localFrame * 0.2 + idx)} />
            </mesh>
          ))}

          {/* Giant Celestial Body Behind Station */}
          {worldProp === 'sun' ? (
            <group position={[0, 7.2, -16]}>
              <mesh>
                <sphereGeometry args={[5.8, 28, 28]} />
                <meshStandardMaterial color="#FACC15" emissive="#F97316" emissiveIntensity={1.8 * pulse} />
              </mesh>
            </group>
          ) : worldProp === 'planet' ? (
            <group position={[0, 6.8, -16]} rotation={[0.3, localFrame * 0.02, 0.25]}>
              <mesh>
                <sphereGeometry args={[4.6, 26, 26]} />
                <meshStandardMaterial color="#EA580C" roughness={0.5} />
              </mesh>
              <mesh rotation={[Math.PI / 2.2, 0, 0]}>
                <torusGeometry args={[7.2, 0.6, 12, 40]} />
                <meshStandardMaterial color="#FDE68A" emissive="#D97706" emissiveIntensity={0.35} />
              </mesh>
            </group>
          ) : (
            /* Iconic Rotating 3D Black Hole + Blazing Orange Accretion Disk */
            <group position={[0, 6.4, -15.5]} rotation={[0.38, 0, localFrame * 0.03]}>
              <mesh>
                <sphereGeometry args={[3.4, 28, 28]} />
                <meshStandardMaterial color="#020617" roughness={0.05} metalness={0.95} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[5.4, 0.95, 16, 48]} />
                <meshStandardMaterial color="#F97316" emissive="#FACC15" emissiveIntensity={1.7 * pulse} />
              </mesh>
              <mesh rotation={[Math.PI / 2.5, 0.35, 0]}>
                <torusGeometry args={[6.9, 0.42, 12, 48]} />
                <meshStandardMaterial color="#A855F7" emissive="#C084FC" emissiveIntensity={1.3} />
              </mesh>
            </group>
          )}

          {/* Orbiting Zero-G Floating Debris Cubes */}
          {[-4.5, -2.5, 2.8, 4.8].map((ox, idx) => {
            const ang = localFrame * 0.05 + idx * 1.6;
            return (
              <mesh
                key={idx}
                position={[ox + Math.cos(ang) * 0.9, 3.2 + Math.sin(ang * 1.3) * 1.4, -4.5 - idx * 1.1]}
                rotation={[ang, ang * 0.8, 0]}
              >
                <boxGeometry args={[0.9, 0.9, 0.9]} />
                <meshStandardMaterial color={idx % 2 === 0 ? '#38BDF8' : '#F472B6'} roughness={0.35} />
              </mesh>
            );
          })}
        </group>
      )}

      {/* ==================== 6. ROBLOX OCEAN (MEGATSUNAMI / DEEP SEA) ==================== */}
      {env === 'roblox-ocean' && (
        <group>
          {/* Wooden Pier Stud Platform for Avatars */}
          <mesh position={[0, -0.25, 0.5]} receiveShadow>
            <boxGeometry args={[11, 0.5, 9]} />
            <meshStandardMaterial map={woodStudTex} roughness={0.6} />
          </mesh>
          {/* Pier Pilings */}
          {[-4.5, 4.5].map((x) => (
            <mesh key={x} position={[x, 1.0, -3.5]}>
              <boxGeometry args={[0.6, 2.6, 0.6]} />
              <meshStandardMaterial color="#78350F" />
            </mesh>
          ))}

          {/* Animated Turquoise Ocean Surface */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.6 + Math.sin(localFrame * 0.14) * 0.18, -10]} receiveShadow>
            <planeGeometry args={[120, 120]} />
            <meshStandardMaterial color="#0284C7" roughness={0.22} metalness={0.25} />
          </mesh>

          {/* Colossal Surging 3D Tsunami Wave Wall */}
          <group position={[0, 0, -14 + Math.min(8.5, localFrame * 0.07)]}>
            <mesh position={[0, 5.2, 0]} castShadow>
              <boxGeometry args={[46, 11.5, 4.5]} />
              <meshStandardMaterial color="#0369A1" emissive="#0284C7" emissiveIntensity={0.35} roughness={0.25} />
            </mesh>
            {/* Curled White Foam Crest on top of Tsunami */}
            <mesh position={[0, 11.2, 1.4]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[2.1, 2.1, 46, 18]} />
              <meshStandardMaterial color="#E0F2FE" emissive="#BAE6FD" emissiveIntensity={0.45} roughness={0.3} />
            </mesh>
          </group>

          {/* Floating Blocky Buoy / Debris */}
          <mesh position={[-5.2, 0.3 + Math.sin(localFrame * 0.2) * 0.4, -6.5]} rotation={[0.2, localFrame * 0.04, 0.15]}>
            <boxGeometry args={[1.6, 1.6, 1.6]} />
            <meshStandardMaterial color="#EF4444" />
          </mesh>
        </group>
      )}

      {/* ==================== 7. ROBLOX DISASTER (1670 KM/H WINDS / FLYING CARS / QUAKE) ==================== */}
      {env === 'roblox-disaster' && (
        <group>
          {/* Cracked Asphalt Baseplate */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <planeGeometry args={[90, 90]} />
            <meshStandardMaterial map={grayStudTex} roughness={0.75} />
          </mesh>

          {/* Glowing Magma / Seismic Cracks across floor */}
          {[-2.2, 1.6, -5.0].map((z, idx) => (
            <mesh key={idx} position={[0, 0.04, z]} rotation={[0, idx === 1 ? 0.18 : -0.14, 0]}>
              <boxGeometry args={[24, 0.06, 0.65]} />
              <meshStandardMaterial color="#F97316" emissive="#EF4444" emissiveIntensity={1.6 * pulse} />
            </mesh>
          ))}

          {/* Tilted Cracked Background Towers */}
          <group rotation={[0, 0, -0.12]}>
            <BlockyBuilding position={[-7.5, 0, -11]} width={5.5} height={18} depth={5.5} color="#EF4444" danger />
          </group>
          <group rotation={[0, 0, 0.15]}>
            <BlockyBuilding position={[7.8, 0, -11.5]} width={5.8} height={20} depth={5.8} color="#F59E0B" danger />
          </group>

          {/* FLYING BLOCKY CARS & DEBRIS STREAKING AT SUPERSONIC SPEED! */}
          {[
            { y: 3.4, z: -5.5, speed: 0.55, offset: 0, color: '#EF4444', size: [3.2, 1.4, 1.8] },
            { y: 6.2, z: -8.0, speed: 0.72, offset: 14, color: '#3B82F6', size: [2.8, 1.3, 1.6] },
            { y: 4.8, z: -3.8, speed: 0.64, offset: 28, color: '#22C55E', size: [1.5, 1.5, 1.5] },
            { y: 8.0, z: -6.5, speed: 0.85, offset: 7, color: '#FACC15', size: [2.4, 1.2, 1.4] },
          ].map((obj, idx) => {
            const x = (((localFrame * obj.speed + obj.offset) % 34) - 17);
            return (
              <mesh
                key={idx}
                position={[x, obj.y + Math.sin(localFrame * 0.25 + idx) * 0.6, obj.z]}
                rotation={[localFrame * 0.14 + idx, localFrame * 0.1, localFrame * 0.18]}
                castShadow
              >
                <boxGeometry args={obj.size} />
                <meshStandardMaterial color={obj.color} roughness={0.35} />
              </mesh>
            );
          })}

          {/* Dark Red Storm Clouds */}
          {[-7, 1, 8].map((cx, idx) => (
            <mesh key={idx} position={[cx, 13.5, -10]}>
              <boxGeometry args={[7, 2.2, 3.5]} />
              <meshStandardMaterial color="#450A0A" emissive="#991B1B" emissiveIntensity={0.45} />
            </mesh>
          ))}
        </group>
      )}

      {/* ==================== 8. ROBLOX NATURE (FOREST / INSECTS / ECOSYSTEM) ==================== */}
      {env === 'roblox-nature' && (
        <group>
          {/* Vibrant Green (or Withered Brown in danger) Grass Stud Baseplate */}
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, 0]} receiveShadow>
            <planeGeometry args={[90, 90]} />
            <meshStandardMaterial map={grassStudTex} roughness={0.6} />
          </mesh>

          {/* Blocky Forest Trees */}
          <BlockyTree position={[-5.8, 0, -6.2]} scale={1.2} />
          <BlockyTree position={[6.0, 0, -5.8]} scale={1.15} />
          <BlockyTree position={[-1.5, 0, -10.5]} scale={1.35} />
          <BlockyTree position={[9.5, 0, -9.0]} scale={1.1} />

          {/* Colorful Blocky Roblox Flowers (fade/shrink when ecosystem collapses) */}
          {!isDanger && [
            [-3.5, -2.5, '#F472B6'], [3.8, -2.2, '#FACC15'], [-2.4, 2.2, '#FB923C'], [2.9, 2.4, '#A855F7'],
          ].map(([fx, fz, col], idx) => (
            <group key={idx} position={[fx, 0, fz]}>
              <mesh position={[0, 0.4, 0]}>
                <boxGeometry args={[0.2, 0.8, 0.2]} />
                <meshStandardMaterial color="#15803D" />
              </mesh>
              <mesh position={[0, 0.9, 0]}>
                <boxGeometry args={[0.7, 0.5, 0.7]} />
                <meshStandardMaterial color={col} />
              </mesh>
            </group>
          ))}

          {/* Giant Cute Blocky Yellow-and-Black Roblox Bees (only in curious/early phase!) */}
          {!isDanger && !isTension && [
            [-2.2, 4.6, -2.0], [2.6, 5.4, -2.8], [0.2, 6.2, -3.5],
          ].map(([bx, by, bz], idx) => (
            <group
              key={idx}
              position={[
                bx + Math.sin(localFrame * 0.14 + idx * 2) * 1.1,
                by + Math.cos(localFrame * 0.2 + idx) * 0.5,
                bz,
              ]}
            >
              <mesh>
                <boxGeometry args={[1.1, 0.75, 0.75]} />
                <meshStandardMaterial color="#FACC15" />
              </mesh>
              <mesh position={[0.15, 0, 0]}>
                <boxGeometry args={[0.28, 0.78, 0.78]} />
                <meshStandardMaterial color="#0F172A" />
              </mesh>
              {/* Buzzing white wings */}
              <mesh position={[0, 0.5, 0]} rotation={[Math.sin(localFrame * 1.4) * 0.5, 0, 0]}>
                <boxGeometry args={[0.5, 0.08, 1.4]} />
                <meshStandardMaterial color="#FFFFFF" transparent opacity={0.8} />
              </mesh>
            </group>
          ))}

          {/* Bright Blue Sky + Square White Clouds */}
          {[-8, 3, 10].map((cx, idx) => (
            <mesh key={idx} position={[cx + Math.sin(localFrame * 0.02 + idx) * 0.8, 14.5, -13]}>
              <boxGeometry args={[5.5, 1.6, 2.4]} />
              <meshStandardMaterial color={isDanger ? '#92400E' : '#FFFFFF'} />
            </mesh>
          ))}
        </group>
      )}
    </group>
  );
};
