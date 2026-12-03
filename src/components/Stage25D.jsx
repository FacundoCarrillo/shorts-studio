import React from 'react';
import { AbsoluteFill, interpolate, spring, useVideoConfig } from 'remotion';

const INK = '#111318';
const STROKE = 4.5;

/**
 * Dynamic 2.5D Camera Controller using Remotion interpolate & spring.
 * Supports: 'wide', 'closeup', 'pan-left', 'pan-right', 'crash-zoom-in', 'low-angle', 'camera-shake'
 */
export const CameraRig = ({
  camera = 'pan-right',
  localFrame = 0,
  durationInFrames = 66,
  focusX = 540,
  focusY = 980,
  children,
}) => {
  const { fps } = useVideoConfig();
  const progress = interpolate(localFrame, [0, Math.max(1, durationInFrames - 1)], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp',
  });

  // Subtle cut entry spring so every 2s micro-scene cut feels snappy
  const cutPop = spring({
    fps,
    frame: localFrame,
    config: { damping: 16, stiffness: 210, mass: 0.7 },
  });

  let scale = interpolate(cutPop, [0, 1], [1.03, 1.0]);
  let tx = 0;
  let ty = 0;
  let rotZ = 0;
  let rotX = 0;
  let originX = 540;
  let originY = 960;
  let parallaxX = 0;

  if (camera === 'wide') {
    scale = interpolate(progress, [0, 1], [1.0, 1.05]);
    parallaxX = interpolate(progress, [0, 1], [-18, 18]);
  } else if (camera === 'closeup') {
    const push = spring({
      fps,
      frame: localFrame,
      config: { damping: 16, stiffness: 160, mass: 0.75 },
    });
    scale = interpolate(push, [0, 1], [1.42, 1.56]) + interpolate(progress, [0, 1], [0, 0.08]);
    originX = focusX;
    originY = focusY - 125;
    ty = 45;
    parallaxX = (540 - focusX) * 0.06;
  } else if (camera === 'pan-left') {
    tx = interpolate(progress, [0, 1], [62, -62]);
    scale = interpolate(progress, [0, 1], [1.09, 1.13]);
    parallaxX = interpolate(progress, [0, 1], [-36, 36]);
  } else if (camera === 'pan-right') {
    tx = interpolate(progress, [0, 1], [-62, 62]);
    scale = interpolate(progress, [0, 1], [1.09, 1.13]);
    parallaxX = interpolate(progress, [0, 1], [36, -36]);
  } else if (camera === 'crash-zoom-in') {
    const crash = spring({
      fps,
      frame: Math.max(0, localFrame - 2),
      config: { damping: 14, stiffness: 175, mass: 0.65 },
    });
    const slowCreep = interpolate(progress, [0, 1], [0, 0.1]);
    scale = interpolate(crash, [0, 1], [1.06, 1.66]) + slowCreep;
    originX = focusX;
    originY = focusY - 120;
    ty = interpolate(crash, [0, 1], [0, 55]);
    parallaxX = (540 - focusX) * 0.08 * crash;
  } else if (camera === 'low-angle') {
    scale = interpolate(progress, [0, 1], [1.14, 1.24]);
    originX = 540;
    originY = 1520;
    rotX = 6.5;
    ty = interpolate(progress, [0, 1], [-28, -56]);
    parallaxX = interpolate(progress, [0, 1], [-18, 18]);
  } else if (camera === 'camera-shake') {
    const env = interpolate(localFrame, [0, 8, durationInFrames], [1.25, 1.0, 0.75], {
      extrapolateRight: 'clamp',
    });
    tx = (Math.sin(localFrame * 1.85) * 11 + Math.cos(localFrame * 3.1) * 6) * env;
    ty = (Math.cos(localFrame * 2.25) * 9 + Math.sin(localFrame * 2.9) * 5) * env;
    rotZ = Math.sin(localFrame * 1.6) * 0.9 * env;
    scale = interpolate(progress, [0, 1], [1.12, 1.22]);
    originX = focusX;
    originY = focusY;
  }

  return (
    <AbsoluteFill
      style={{
        backgroundColor: '#0E131F',
        overflow: 'hidden',
        perspective: '1150px',
      }}
    >
      <div
        style={{
          width: 1080,
          height: 1920,
          transformOrigin: `${originX}px ${originY}px`,
          transform: `translate3d(${tx}px, ${ty}px, 0px) rotateX(${rotX}deg) rotateZ(${rotZ}deg) scale(${scale})`,
          transformStyle: 'preserve-3d',
        }}
      >
        {typeof children === 'function' ? children({ parallaxX, progress, localFrame }) : children}
      </div>
    </AbsoluteFill>
  );
};

// ==================== PERSPECTIVE FLOOR GENERATORS ====================
const WoodPerspectiveFloor = ({ vx, wallBottom = 1140, mainColor = '#C68B59', altColor = '#B07645' }) => {
  const planks = [-900, -640, -420, -240, -90, 60, 210, 390, 600, 840, 1120];
  const jointsY = [1215, 1310, 1435, 1595, 1785];
  return (
    <g>
      <rect x="-120" y={wallBottom} width="1320" height={1960 - wallBottom} fill={mainColor} />
      {/* Subtle depth gradient */}
      <rect x="-120" y={wallBottom} width="1320" height="110" fill="rgba(0,0,0,0.14)" />
      {/* Alternating shaded wood strips */}
      {planks.slice(0, -1).map((xBottom, idx) => {
        if (idx % 2 === 0) return null;
        const nextBottom = planks[idx + 1];
        const t = (wallBottom - 840) / (1920 - 840);
        const xTop1 = vx + (xBottom - vx) * t;
        const xTop2 = vx + (nextBottom - vx) * t;
        return (
          <polygon
            key={idx}
            points={`${xTop1},${wallBottom} ${xTop2},${wallBottom} ${nextBottom},1940 ${xBottom},1940`}
            fill={altColor}
            opacity="0.55"
          />
        );
      })}
      {/* Converging perspective plank lines */}
      {planks.map((xBottom, idx) => {
        const t = (wallBottom - 840) / (1920 - 840);
        const xTop = vx + (xBottom - vx) * t;
        return (
          <line
            key={`l-${idx}`}
            x1={xTop}
            y1={wallBottom}
            x2={xBottom}
            y2={1940}
            stroke={INK}
            strokeWidth="3"
            opacity="0.7"
          />
        );
      })}
      {/* Horizontal plank joints */}
      {jointsY.map((jy, idx) => (
        <line
          key={`j-${idx}`}
          x1="-120"
          y1={jy}
          x2="1200"
          y2={jy}
          stroke={INK}
          strokeWidth="2.5"
          opacity="0.35"
        />
      ))}
      <line x1="-120" y1={wallBottom} x2="1200" y2={wallBottom} stroke={INK} strokeWidth={STROKE} />
    </g>
  );
};

const CeramicTileFloor = ({ vx, wallBottom = 1140 }) => {
  const cols = [-850, -560, -310, -90, 110, 310, 530, 780, 1060, 1360];
  const rows = [1140, 1205, 1285, 1385, 1510, 1665, 1855, 2020];
  return (
    <g>
      <rect x="-120" y={wallBottom} width="1320" height={1960 - wallBottom} fill="#DDE7EE" />
      {/* Checkerboard perspective ceramic tiles */}
      {rows.slice(0, -1).map((y1, rIdx) => {
        const y2 = rows[rIdx + 1];
        const t1 = (y1 - 830) / (1920 - 830);
        const t2 = (y2 - 830) / (1920 - 830);
        return cols.slice(0, -1).map((xb1, cIdx) => {
          if ((rIdx + cIdx) % 2 !== 0) return null;
          const xb2 = cols[cIdx + 1];
          const x1a = vx + (xb1 - vx) * t1;
          const x2a = vx + (xb2 - vx) * t1;
          const x2b = vx + (xb2 - vx) * t2;
          const x1b = vx + (xb1 - vx) * t2;
          return (
            <polygon
              key={`${rIdx}-${cIdx}`}
              points={`${x1a},${y1} ${x2a},${y1} ${x2b},${y2} ${x1b},${y2}`}
              fill="#AFC2D0"
            />
          );
        });
      })}
      {cols.map((xb, idx) => {
        const t = (wallBottom - 830) / (1920 - 830);
        const xt = vx + (xb - vx) * t;
        return <line key={idx} x1={xt} y1={wallBottom} x2={xb} y2={1960} stroke={INK} strokeWidth="2.8" opacity="0.65" />;
      })}
      {rows.map((ry, idx) => (
        <line key={idx} x1="-120" y1={ry} x2="1200" y2={ry} stroke={INK} strokeWidth="2.8" opacity="0.55" />
      ))}
      <line x1="-120" y1={wallBottom} x2="1200" y2={wallBottom} stroke={INK} strokeWidth={STROKE} />
    </g>
  );
};

// Perspective 3-Wall Room Shell with Molded Baseboards (Zócalos) & Ceiling
const RoomWallsShell = ({
  wallBack = '#E9ECEF',
  wallSide = '#CED4DA',
  ceilingColor = '#F8F9FA',
  baseboardColor = '#FFFFFF',
  shiftX = 0,
}) => {
  const L = 145 + shiftX * 0.45;
  const R = 935 + shiftX * 0.45;
  const T = 230;
  const B = 1140;

  return (
    <g>
      {/* Ceiling */}
      <polygon
        points={`-120,0 1200,0 ${R},${T} ${L},${T}`}
        fill={ceilingColor}
        stroke={INK}
        strokeWidth={STROKE}
      />
      {/* Back Wall */}
      <rect x={L} y={T} width={R - L} height={B - T} fill={wallBack} stroke={INK} strokeWidth={STROKE} />
      {/* Left Side Perspective Wall */}
      <polygon
        points={`-120,40 ${L},${T} ${L},${B} -120,1470`}
        fill={wallSide}
        stroke={INK}
        strokeWidth={STROKE}
      />
      {/* Right Side Perspective Wall */}
      <polygon
        points={`${R},${T} 1200,40 1200,1470 ${R},${B}`}
        fill={wallSide}
        stroke={INK}
        strokeWidth={STROKE}
      />
      {/* Back Wall Baseboard (Zócalo) */}
      <rect x={L} y={B - 34} width={R - L} height="34" fill={baseboardColor} stroke={INK} strokeWidth={STROKE} />
      {/* Left Wall Perspective Baseboard (Zócalo) */}
      <polygon
        points={`-120,1424 ${L},${B - 34} ${L},${B} -120,1470`}
        fill={baseboardColor}
        stroke={INK}
        strokeWidth={STROKE}
      />
      {/* Right Wall Perspective Baseboard (Zócalo) */}
      <polygon
        points={`${R},${B - 34} 1200,1424 1200,1470 ${R},${B}`}
        fill={baseboardColor}
        stroke={INK}
        strokeWidth={STROKE}
      />
    </g>
  );
};

// ==================== ROOM 1: BEDROOM (Cama + Ventana con Luz + Zócalos + Piso Madera) ====================
const BedroomScene = ({ parallaxX, prop, localFrame }) => {
  const vx = 540 + parallaxX * 0.5;
  const siren = prop === 'siren_window_glow';
  const sirenRed = Math.sin(localFrame * 0.55) > 0;

  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="bedBeam" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop
            offset="0%"
            stopColor={siren ? (sirenRed ? '#FF3B5C' : '#38A3FF') : '#FFF3B0'}
            stopOpacity="0.48"
          />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      <WoodPerspectiveFloor vx={vx} mainColor="#C58B5B" altColor="#AE7445" />
      <RoomWallsShell wallBack="#DCE4F2" wallSide="#B8C4DC" baseboardColor="#F8FAFC" shiftX={parallaxX} />

      {/* Window on Back-Left with Outdoor Sky & Curtains */}
      <g transform={`translate(${210 + parallaxX * 0.45}, 360)`}>
        <rect
          x="0"
          y="0"
          width="230"
          height="310"
          rx="8"
          fill={siren ? (sirenRed ? '#FF4D6D' : '#2D9CDB') : '#8ECAE6'}
          stroke={INK}
          strokeWidth={STROKE}
        />
        {/* Sun / clouds outside */}
        <circle cx="170" cy="70" r="32" fill={siren ? '#FFFFFF' : '#FFD166'} stroke={INK} strokeWidth="3.5" />
        {/* Window cross mullions */}
        <line x1="115" y1="0" x2="115" y2="310" stroke={INK} strokeWidth={STROKE} />
        <line x1="0" y1="155" x2="230" y2="155" stroke={INK} strokeWidth={STROKE} />
        {/* Window sill */}
        <rect x="-14" y="304" width="258" height="22" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
        {/* Curtains */}
        <path d="M-10,-8 L48,-8 L34,305 L-12,295 Z" fill="#E07A5F" stroke={INK} strokeWidth={STROKE} />
        <path d="M182,-8 L240,-8 L242,295 L196,305 Z" fill="#E07A5F" stroke={INK} strokeWidth={STROKE} />
      </g>

      {/* Framed Wall Picture */}
      <g transform={`translate(${660 + parallaxX * 0.45}, 420)`}>
        <rect x="0" y="0" width="160" height="120" rx="6" fill="#F4A261" stroke={INK} strokeWidth={STROKE} />
        <rect x="16" y="16" width="128" height="88" fill="#E9C46A" stroke={INK} strokeWidth="3" />
        <polygon points="24,96 68,48 105,88 124,66 138,96" fill="#2A9D8F" stroke={INK} strokeWidth="3" />
      </g>

      {/* 2.5D Bed (Cama con respaldo, almohada, acolchado y sombra proyectada) */}
      <g transform={`translate(${575 + parallaxX * 0.72}, 865)`}>
        {/* Cast floor shadow */}
        <ellipse cx="155" cy="365" rx="215" ry="38" fill="rgba(10,14,24,0.34)" />
        {/* Headboard 2.5D */}
        <rect x="18" y="0" width="300" height="145" rx="14" fill="#7F4F24" stroke={INK} strokeWidth={STROKE} />
        <rect x="0" y="10" width="26" height="145" rx="8" fill="#582F0E" stroke={INK} strokeWidth={STROKE} />
        {/* Pillow */}
        <rect x="52" y="88" width="135" height="58" rx="22" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
        {/* Mattress & Cel-shaded Comforter */}
        <polygon
          points="0,140 325,140 365,285 -35,285"
          fill="#4EA8DE"
          stroke={INK}
          strokeWidth={STROKE}
        />
        {/* Front 3D thickness of bed */}
        <rect x="-35" y="285" width="400" height="55" rx="6" fill="#277DA1" stroke={INK} strokeWidth={STROKE} />
        {/* Bed legs */}
        <rect x="-22" y="340" width="24" height="32" fill="#582F0E" stroke={INK} strokeWidth={STROKE} />
        <rect x="328" y="340" width="24" height="32" fill="#582F0E" stroke={INK} strokeWidth={STROKE} />
      </g>

      {/* Nightstand (Mesa de luz + reloj) */}
      <g transform={`translate(${175 + parallaxX * 0.72}, 985)`}>
        <ellipse cx="70" cy="235" rx="85" ry="22" fill="rgba(10,14,24,0.3)" />
        <rect x="0" y="30" width="135" height="190" rx="8" fill="#9C6644" stroke={INK} strokeWidth={STROKE} />
        <rect x="16" y="52" width="103" height="62" rx="4" fill="#B08968" stroke={INK} strokeWidth="3.5" />
        <circle cx="67" cy="83" r="7" fill="#FFD166" stroke={INK} strokeWidth="3" />
        {/* Alarm clock */}
        <rect x="30" y="-8" width="76" height="38" rx="8" fill="#2B2D42" stroke={INK} strokeWidth={STROKE} />
        <rect x="42" y="2" width="52" height="18" rx="3" fill={siren ? '#FF4D6D' : '#72EFDD'} />
      </g>

      {/* Volumetric Light Beam across room */}
      <polygon
        points={`${210 + parallaxX * 0.45},360 ${440 + parallaxX * 0.45},360 ${760 + parallaxX * 0.8},1480 ${160 + parallaxX * 0.8},1480`}
        fill="url(#bedBeam)"
        style={{ pointerEvents: 'none' }}
      />
    </svg>
  );
};

// ==================== ROOM 2: LIVING ROOM (Sillón + Ventana con Luz + Zócalos + Parquet) ====================
const LivingRoomScene = ({ parallaxX, prop }) => {
  const vx = 540 + parallaxX * 0.5;
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="livingBeam" x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF3B0" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#FFF3B0" stopOpacity="0" />
        </linearGradient>
      </defs>

      <WoodPerspectiveFloor vx={vx} mainColor="#BA7D4B" altColor="#A16638" />
      <RoomWallsShell wallBack="#F2E9E4" wallSide="#D8C8BE" baseboardColor="#FFFFFF" shiftX={parallaxX} />

      {/* Perspective Carpet on Wood Floor */}
      <polygon
        points={`${260 + parallaxX * 0.7},1245 ${820 + parallaxX * 0.7},1245 ${940 + parallaxX * 0.9},1560 ${140 + parallaxX * 0.9},1560`}
        fill="#E63946"
        stroke={INK}
        strokeWidth={STROKE}
      />
      <polygon
        points={`${300 + parallaxX * 0.72},1275 ${780 + parallaxX * 0.72},1275 ${880 + parallaxX * 0.88},1520 ${200 + parallaxX * 0.88},1520`}
        fill="#F1FAEE"
        opacity="0.25"
      />

      {/* Large Bright Window on Right Back Wall */}
      <g transform={`translate(${635 + parallaxX * 0.45}, 340)`}>
        <rect x="0" y="0" width="245" height="350" rx="8" fill="#90E0EF" stroke={INK} strokeWidth={STROKE} />
        <rect x="20" y="210" width="205" height="125" fill="#70C1B3" />
        <line x1="122" y1="0" x2="122" y2="350" stroke={INK} strokeWidth={STROKE} />
        <line x1="0" y1="175" x2="245" y2="175" stroke={INK} strokeWidth={STROKE} />
        <rect x="-14" y="344" width="273" height="22" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
      </g>

      {/* Wall Art + Standing Lamp */}
      <g transform={`translate(${225 + parallaxX * 0.45}, 390)`}>
        <rect x="0" y="0" width="190" height="135" rx="8" fill="#264653" stroke={INK} strokeWidth={STROKE} />
        <circle cx="95" cy="67" r="38" fill="#E9C46A" stroke={INK} strokeWidth="3.5" />
      </g>

      {/* 2.5D Sofa (Sillón con apoyabrazos, almohadones y sombra proyectada) */}
      <g transform={`translate(${215 + parallaxX * 0.72}, 895)`}>
        <ellipse cx="265" cy="340" rx="295" ry="40" fill="rgba(10,14,24,0.34)" />
        {/* Sofa backrest */}
        <rect x="35" y="0" width="460" height="165" rx="28" fill="#2A9D8F" stroke={INK} strokeWidth={STROKE} />
        <line x1="265" y1="14" x2="265" y2="165" stroke={INK} strokeWidth={STROKE} />
        {/* Seat cushions */}
        <rect x="35" y="140" width="460" height="95" rx="20" fill="#38B2A3" stroke={INK} strokeWidth={STROKE} />
        <line x1="265" y1="140" x2="265" y2="235" stroke={INK} strokeWidth={STROKE} />
        {/* Left & Right 2.5D Armrests */}
        <rect x="-10" y="72" width="68" height="195" rx="24" fill="#21867A" stroke={INK} strokeWidth={STROKE} />
        <rect x="472" y="72" width="68" height="195" rx="24" fill="#21867A" stroke={INK} strokeWidth={STROKE} />
        {/* Lower base + wooden legs */}
        <rect x="10" y="232" width="510" height="52" rx="10" fill="#1D6F65" stroke={INK} strokeWidth={STROKE} />
        <rect x="32" y="284" width="24" height="36" fill="#6C462B" stroke={INK} strokeWidth={STROKE} />
        <rect x="474" y="284" width="24" height="36" fill="#6C462B" stroke={INK} strokeWidth={STROKE} />
      </g>

      {/* Optional Scene Props: Money Stacks or Giant Fine */}
      {prop === 'money_stacks' && (
        <g transform={`translate(${690 + parallaxX * 0.85}, 1165)`}>
          <ellipse cx="95" cy="155" rx="115" ry="24" fill="rgba(0,0,0,0.3)" />
          {[0, 1, 2].map((stack) => (
            <g key={stack} transform={`translate(${stack * 58}, ${-stack * 18})`}>
              <rect x="0" y="60" width="88" height="52" rx="6" fill="#52B788" stroke={INK} strokeWidth={STROKE} />
              <rect x="28" y="60" width="24" height="52" fill="#FFE169" stroke={INK} strokeWidth="3" />
            </g>
          ))}
        </g>
      )}
      {prop === 'giant_fine' && (
        <g transform={`translate(${700 + parallaxX * 0.85}, 1260) rotate(-9)`}>
          <rect x="0" y="0" width="180" height="125" rx="6" fill="#FFF3B0" stroke={INK} strokeWidth={STROKE} />
          <rect x="18" y="16" width="144" height="24" rx="4" fill="#E63946" />
          <line x1="22" y1="62" x2="155" y2="62" stroke={INK} strokeWidth="5" />
          <line x1="22" y1="86" x2="130" y2="86" stroke={INK} strokeWidth="5" />
        </g>
      )}

      <polygon
        points={`${635 + parallaxX * 0.45},340 ${880 + parallaxX * 0.45},340 ${620 + parallaxX * 0.8},1480 ${180 + parallaxX * 0.8},1480`}
        fill="url(#livingBeam)"
      />
    </svg>
  );
};

// ==================== ROOM 3: KITCHEN / HALL (Heladera + Puerta + Piso Cerámica con Fuga) ====================
const KitchenHallScene = ({ parallaxX, prop }) => {
  const vx = 540 + parallaxX * 0.5;
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <CeramicTileFloor vx={vx} />
      <RoomWallsShell wallBack="#EDF6F9" wallSide="#CBE1E8" baseboardColor="#FFFFFF" shiftX={parallaxX} />

      {/* 2.5D Refrigerator (Heladera con freezer, manijas e imanes) */}
      <g transform={`translate(${165 + parallaxX * 0.65}, 520)`}>
        <ellipse cx="120" cy="655" rx="140" ry="30" fill="rgba(10,14,24,0.32)" />
        {/* 3D Side depth panel */}
        <polygon points="215,12 252,32 252,635 215,635" fill="#98B4C4" stroke={INK} strokeWidth={STROKE} />
        {/* Main Front Fridge Body */}
        <rect x="0" y="0" width="215" height="640" rx="18" fill="#F8FAFC" stroke={INK} strokeWidth={STROKE} />
        {/* Freezer Divider */}
        <line x1="0" y1="215" x2="215" y2="215" stroke={INK} strokeWidth={STROKE} />
        {/* Chrome Handles */}
        <rect x="176" y="70" width="16" height="110" rx="8" fill="#CBD5E1" stroke={INK} strokeWidth="3.5" />
        <rect x="176" y="255" width="16" height="165" rx="8" fill="#CBD5E1" stroke={INK} strokeWidth="3.5" />
        {/* Fridge Magnets / Note */}
        <rect x="42" y="90" width="58" height="48" rx="4" fill="#FFD166" stroke={INK} strokeWidth="3.5" />
        <circle cx="71" cy="92" r="9" fill="#EF476F" stroke={INK} strokeWidth="3" />
      </g>

      {/* 2.5D Front Door (Puerta con marco, paneles, picaporte y luz inferior) */}
      <g transform={`translate(${665 + parallaxX * 0.55}, 455)`}>
        {/* Outer Door Frame */}
        <rect x="-18" y="-18" width="256" height="703" rx="6" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
        {/* Wood Door Leaf */}
        <rect x="0" y="0" width="220" height="685" fill="#8D5524" stroke={INK} strokeWidth={STROKE} />
        {/* Recessed Panels */}
        <rect x="28" y="38" width="164" height="230" rx="6" fill="#A66A38" stroke={INK} strokeWidth="3.5" />
        <rect x="28" y="315" width="164" height="295" rx="6" fill="#A66A38" stroke={INK} strokeWidth="3.5" />
        {/* Peephole & Brass Doorknob */}
        <circle cx="110" cy="145" r="9" fill="#FFD166" stroke={INK} strokeWidth="3.5" />
        <circle cx="36" cy="365" r="16" fill="#FFD166" stroke={INK} strokeWidth={STROKE} />
        {/* Daylight glow strip under door */}
        <polygon points="-10,685 230,685 280,745 -50,745" fill="rgba(255, 240, 150, 0.55)" />
      </g>

      {/* Paint Bucket Prop in s02 */}
      {prop === 'paint_bucket' && (
        <g transform={`translate(${710 + parallaxX * 0.85}, 1190)`}>
          <ellipse cx="62" cy="148" rx="75" ry="18" fill="rgba(0,0,0,0.3)" />
          <rect x="8" y="24" width="108" height="120" rx="10" fill="#E2E8F0" stroke={INK} strokeWidth={STROKE} />
          <ellipse cx="62" cy="24" rx="54" ry="16" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
          <path d="M22,28 L22,78 Q34,92 44,74 L44,28 Z" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
        </g>
      )}
    </svg>
  );
};

// ==================== ROOM 4: MINISTRY OFFICE (Despacho 2.5D con Zócalos, Ventanal y Escritorio) ====================
const MinistryOfficeScene = ({ parallaxX, prop }) => {
  const vx = 540 + parallaxX * 0.5;
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <WoodPerspectiveFloor vx={vx} mainColor="#8C5A3C" altColor="#75482E" />
      <RoomWallsShell wallBack="#D8E2DC" wallSide="#B7C6BE" baseboardColor="#F8F9FA" shiftX={parallaxX} />

      {/* Tall Arched Ministry Window */}
      <g transform={`translate(${415 + parallaxX * 0.42}, 305)`}>
        <path
          d="M0,380 L0,125 A125,125 0 0,1 250,125 L250,380 Z"
          fill="#ADE8F4"
          stroke={INK}
          strokeWidth={STROKE}
        />
        <line x1="125" y1="0" x2="125" y2="380" stroke={INK} strokeWidth={STROKE} />
        <line x1="0" y1="195" x2="250" y2="195" stroke={INK} strokeWidth={STROKE} />
      </g>

      {/* Ceremonial Flag */}
      <g transform={`translate(${745 + parallaxX * 0.55}, 410)`}>
        <line x1="25" y1="-25" x2="25" y2="690" stroke={INK} strokeWidth="9" />
        <circle cx="25" cy="-32" r="15" fill="#FFD166" stroke={INK} strokeWidth="3.5" />
        <path d="M28,0 L145,45 L125,245 L28,205 Z" fill="#3A86FF" stroke={INK} strokeWidth={STROKE} />
        <path d="M28,72 L138,112 L132,172 L28,136 Z" fill="#FFFFFF" />
      </g>

      {/* Executive Desk behind/beside actors */}
      <g transform={`translate(${255 + parallaxX * 0.78}, 1035)`}>
        <ellipse cx="285" cy="245" rx="310" ry="34" fill="rgba(0,0,0,0.34)" />
        <polygon points="25,0 545,0 585,68 -15,68" fill="#7F4F24" stroke={INK} strokeWidth={STROKE} />
        <rect x="0" y="68" width="570" height="165" rx="8" fill="#582F0E" stroke={INK} strokeWidth={STROKE} />
        <rect x="65" y="96" width="440" height="108" rx="6" fill="#6F3E18" stroke={INK} strokeWidth="3.5" />
        {prop === 'money_stacks' && (
          <g transform="translate(365, -48)">
            <rect x="0" y="10" width="96" height="44" rx="6" fill="#52B788" stroke={INK} strokeWidth={STROKE} />
            <rect x="36" y="-22" width="96" height="44" rx="6" fill="#40916C" stroke={INK} strokeWidth={STROKE} />
          </g>
        )}
        {prop === 'official_stamp' && (
          <g transform="translate(390, -42)">
            <rect x="0" y="22" width="115" height="32" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth="3.5" />
            <circle cx="58" cy="38" r="12" fill="#E63946" />
          </g>
        )}
      </g>
    </svg>
  );
};

// ==================== SCENE 5: HOUSE FRONT & PERSPECTIVE STREET (Vereda, Puerta, Ventana y Recuadro) ====================
const HouseFrontStreetScene = ({ parallaxX, prop, localFrame }) => {
  const vx = 540 + parallaxX * 0.45;
  const isNightRain = prop === 'rain_washout';
  const sidewalkTiles = [-700, -420, -160, 90, 340, 590, 840, 1120, 1400];

  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      {/* Sky */}
      <rect x="-120" y="0" width="1320" height="980" fill={isNightRain ? '#1D2D44' : '#8ECAE6'} />

      {/* Bruno's 2.5D House Facade with Zócalo, Door & Lit Window */}
      <g transform={`translate(${parallaxX * 0.4}, 0)`}>
        <rect x="60" y="230" width="960" height="835" fill={isNightRain ? '#6C757D' : '#F4D58D'} stroke={INK} strokeWidth={STROKE} />
        {/* Roof eave */}
        <polygon points="20,235 540,95 1060,235" fill="#BC4749" stroke={INK} strokeWidth={STROKE} />
        {/* Stone Baseboard (Zócalo exterior) */}
        <rect x="60" y="995" width="960" height="70" fill="#8D99AE" stroke={INK} strokeWidth={STROKE} />
        {/* Front Door */}
        <rect x="185" y="575" width="195" height="490" rx="6" fill="#7F4F24" stroke={INK} strokeWidth={STROKE} />
        <circle cx="348" cy="835" r="13" fill="#FFD166" stroke={INK} strokeWidth="3.5" />
        {/* Lit House Window */}
        <rect x="575" y="545" width="295" height="250" rx="8" fill="#FFF3B0" stroke={INK} strokeWidth={STROKE} />
        <line x1="722" y1="545" x2="722" y2="795" stroke={INK} strokeWidth={STROKE} />
        <line x1="575" y1="670" x2="870" y2="670" stroke={INK} strokeWidth={STROKE} />
        <rect x="558" y="790" width="329" height="22" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
      </g>

      {/* Perspective Tiled Sidewalk (Vereda con fuga) */}
      <rect x="-120" y="1065" width="1320" height="235" fill={isNightRain ? '#778DA9' : '#DEE2E6'} stroke={INK} strokeWidth={STROKE} />
      {sidewalkTiles.map((xb, idx) => {
        const xt = vx + (xb - vx) * 0.55;
        return <line key={idx} x1={xt} y1="1065" x2={xb} y2="1300" stroke={INK} strokeWidth="3" opacity="0.55" />;
      })}
      {/* 3D Curb Step */}
      <rect x="-120" y="1300" width="1320" height="34" fill="#ADB5BD" stroke={INK} strokeWidth={STROKE} />

      {/* Perspective Asphalt Street */}
      <rect x="-120" y="1334" width="1320" height="620" fill={isNightRain ? '#1B263B' : '#343A40'} stroke={INK} strokeWidth={STROKE} />

      {/* THE PAINTED PARKING BOX ("VIP-00X") ONLY FOR LEGACY PARKING PROPS; OTHERWISE CLEAN STREET LANE DASHES */}
      {['vip_box', 'velvet_barriers', 'glass_dome', 'rain_washout'].includes(prop) ? (
        <g opacity={isNightRain ? Math.max(0.14, 1 - localFrame / 42) : 1}>
          <polygon
            points={`${285 + parallaxX * 0.85},1375 ${795 + parallaxX * 0.85},1375 ${910 + parallaxX * 1.05},1685 ${170 + parallaxX * 1.05},1685`}
            fill="rgba(255,255,255,0.08)"
            stroke="#FFFFFF"
            strokeWidth="16"
            strokeLinejoin="round"
          />
          <text
            x={540 + parallaxX * 0.95}
            y="1555"
            textAnchor="middle"
            fill="#FFFFFF"
            fontFamily="'Arial Black', sans-serif"
            fontWeight="900"
            fontSize="68"
            letterSpacing="4"
          >
            VIP-00X
          </text>
        </g>
      ) : prop !== 'stolen_outline' && (
        <g opacity="0.65">
          {[140, 440, 740, 1040].map((dx, i) => (
            <rect
              key={i}
              x={dx + parallaxX * 0.95 - 70}
              y="1560"
              width="140"
              height="24"
              rx="6"
              fill="#FFD166"
            />
          ))}
        </g>
      )}

      {/* Stolen dashed chalk outline + thief carrying white rectangle in s20 */}
      {prop === 'stolen_outline' && (
        <polygon
          points={`${285 + parallaxX * 0.85},1375 ${795 + parallaxX * 0.85},1375 ${910 + parallaxX * 1.05},1685 ${170 + parallaxX * 1.05},1685`}
          fill="rgba(0,0,0,0.22)"
          stroke="#FFD166"
          strokeWidth="10"
          strokeDasharray="28 20"
        />
      )}

      {/* Golden Velvet Diplomatic Barriers */}
      {prop === 'velvet_barriers' && (
        <g transform={`translate(${parallaxX * 0.9}, 0)`}>
          {[220, 860].map((px) => (
            <g key={px}>
              <ellipse cx={px} cy="1415" rx="38" ry="12" fill="#FFB703" stroke={INK} strokeWidth={STROKE} />
              <rect x={px - 9} y="1215" width="18" height="200" fill="#FFD166" stroke={INK} strokeWidth={STROKE} />
              <circle cx={px} cy="1208" r="20" fill="#FFB703" stroke={INK} strokeWidth={STROKE} />
            </g>
          ))}
          <path d="M235,1245 Q540,1345 845,1245" fill="none" stroke="#D90429" strokeWidth="18" strokeLinecap="round" />
          <path d="M235,1245 Q540,1345 845,1245" fill="none" stroke={INK} strokeWidth="4" strokeLinecap="round" />
        </g>
      )}

      {/* Bulletproof Glass Dome over the paint in s15 */}
      {prop === 'glass_dome' && (
        <g transform={`translate(${parallaxX * 0.9}, 0)`}>
          <path
            d="M195,1520 A345,320 0 0,1 885,1520 Z"
            fill="rgba(144, 224, 239, 0.36)"
            stroke="#FFFFFF"
            strokeWidth="8"
          />
          <path
            d="M195,1520 A345,320 0 0,1 885,1520 Z"
            fill="none"
            stroke={INK}
            strokeWidth={STROKE}
          />
          <path d="M300,1445 A240,220 0 0,1 480,1265" fill="none" stroke="#FFFFFF" strokeWidth="10" strokeLinecap="round" opacity="0.75" />
        </g>
      )}

      {/* Live TV Badge & Camera Tripod in s12 */}
      {prop === 'tv_live' && (
        <g transform="translate(740, 290)">
          <rect x="0" y="0" width="225" height="68" rx="14" fill="#D90429" stroke={INK} strokeWidth={STROKE} />
          <circle cx="38" cy="34" r="12" fill="#FFFFFF" />
          <text x="132" y="47" textAnchor="middle" fill="#FFFFFF" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="34">
            EN VIVO
          </text>
        </g>
      )}

      {/* Pouring Storm Rain Streaks in s19 */}
      {isNightRain && (
        <g>
          {Array.from({ length: 34 }).map((_, i) => {
            const rx = ((i * 97 + localFrame * 26) % 1180) - 50;
            const ry = ((i * 173 + localFrame * 58) % 1920);
            return (
              <line
                key={i}
                x1={rx}
                y1={ry}
                x2={rx - 22}
                y2={ry + 75}
                stroke="#A9DEF9"
                strokeWidth="4.5"
                strokeLinecap="round"
                opacity="0.78"
              />
            );
          })}
        </g>
      )}
    </svg>
  );
};

// ==================== NEW SCENE 6: STREET NIGHT (Calle nocturna con faroles) ====================
const StreetNightScene = ({ parallaxX, localFrame }) => {
  const vx = 540 + parallaxX * 0.45;
  const flicker = ((localFrame % 37) === 11 || (localFrame % 37) === 12) ? 0.52 : 1;
  const sidewalkCols = [-680, -400, -140, 120, 380, 640, 900, 1180, 1460];

  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#050914" />
          <stop offset="55%" stopColor="#101D38" />
          <stop offset="100%" stopColor="#1D2D50" />
        </linearGradient>
        <linearGradient id="lampCone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFE066" stopOpacity="0.48" />
          <stop offset="100%" stopColor="#FFE066" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect x="-140" y="0" width="1360" height="1140" fill="url(#nightSky)" />

      {/* Crescent Moon & Stars */}
      <g transform={`translate(${parallaxX * 0.12}, 0)`}>
        <circle cx="850" cy="210" r="56" fill="#FEF3C7" stroke={INK} strokeWidth={STROKE} />
        <circle cx="874" cy="196" r="46" fill="#0B1328" />
        {[[140, 150], [290, 95], [470, 175], [640, 120], [970, 290], [210, 270]].map(([sx, sy], i) => (
          <circle key={i} cx={sx} cy={sy} r={i % 2 === 0 ? 4.5 : 3} fill="#E2E8F0" opacity="0.85" />
        ))}
      </g>

      {/* Distant City Skyline Silhouette */}
      <g transform={`translate(${parallaxX * 0.25}, 0)`}>
        {[
          [0, 510, 190, 620],
          [175, 420, 210, 710],
          [370, 330, 310, 800],
          [665, 455, 220, 675],
          [870, 390, 240, 740],
        ].map(([bx, by, bw, bh], idx) => (
          <g key={idx}>
            <rect x={bx} y={by} width={bw} height={bh} fill={idx === 2 ? '#1B2436' : '#111827'} stroke={INK} strokeWidth={STROKE} />
            {/* Select lit windows */}
            {[0, 1, 2, 3].map((row) =>
              [0, 1].map((col) => {
                const lit = (idx + row + col) % 3 === 0;
                return (
                  <rect
                    key={`${row}-${col}`}
                    x={bx + 28 + col * (bw * 0.44)}
                    y={by + 42 + row * 95}
                    width={46}
                    height={56}
                    rx="4"
                    fill={lit ? '#FDE68A' : '#0B101B'}
                    stroke={INK}
                    strokeWidth="3"
                    opacity={lit ? 0.85 : 0.9}
                  />
                );
              })
            )}
          </g>
        ))}
        {/* Main Building Entrance Awning & Glowing Lobby */}
        <rect x="445" y="795" width="160" height="295" rx="6" fill="#1E293B" stroke={INK} strokeWidth={STROKE} />
        <rect x="468" y="820" width="114" height="240" fill="#FDE68A" opacity="0.55" stroke={INK} strokeWidth="3.5" />
        <rect x="425" y="750" width="200" height="48" rx="6" fill="#991B1B" stroke={INK} strokeWidth={STROKE} />
        <text x="525" y="784" textAnchor="middle" fill="#FFFFFF" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="24">
          EDIFICIO 13
        </text>
      </g>

      {/* Sidewalk + Curb + Dark Asphalt Road */}
      <rect x="-140" y="1085" width="1360" height="235" fill="#475569" stroke={INK} strokeWidth={STROKE} />
      {sidewalkCols.map((xb, idx) => {
        const xt = vx + (xb - vx) * 0.56;
        return <line key={idx} x1={xt} y1="1085" x2={xb} y2="1320" stroke={INK} strokeWidth="3" opacity="0.6" />;
      })}
      <rect x="-140" y="1320" width="1360" height="32" fill="#334155" stroke={INK} strokeWidth={STROKE} />
      <rect x="-140" y="1352" width="1360" height="600" fill="#0F172A" stroke={INK} strokeWidth={STROKE} />

      {/* Road dashes + wet reflections */}
      {[120, 420, 720, 1020].map((dx, i) => (
        <rect key={i} x={dx + parallaxX * 0.9 - 65} y="1560" width="130" height="20" rx="5" fill="#FBBF24" opacity="0.55" />
      ))}

      {/* Streetlamps (Faroles) with Volumetric Glow Cones */}
      {[185, 895].map((lx, idx) => (
        <g key={lx} transform={`translate(${lx + parallaxX * 0.68}, 420)`} opacity={idx === 1 ? flicker : 1}>
          {/* Volumetric light cone */}
          <polygon points="0,35 -185,840 185,840" fill="url(#lampCone)" />
          {/* Cast iron post */}
          <rect x="-12" y="20" width="24" height="675" fill="#1E293B" stroke={INK} strokeWidth={STROKE} />
          <rect x="-26" y="665" width="52" height="40" rx="6" fill="#0F172A" stroke={INK} strokeWidth={STROKE} />
          {/* Glowing lantern head */}
          <ellipse cx="0" cy="18" rx="44" ry="22" fill="#FEF08A" stroke={INK} strokeWidth={STROKE} />
          <path d="M-48,8 Q0,-26 48,8 Z" fill="#0F172A" stroke={INK} strokeWidth={STROKE} />
        </g>
      ))}
    </svg>
  );
};

// ==================== NEW SCENE 7: APARTMENT HALLWAY (Pasillo con puertas y luz parpadeante) ====================
const ApartmentHallwayScene = ({ parallaxX, prop, localFrame }) => {
  const shift = parallaxX * 0.45;
  // Eerie fluorescent ceiling flicker
  const flickerDip = ((localFrame % 23) === 7 || (localFrame % 23) === 8 || (localFrame % 41) === 19) ? 0.38 : 1;
  const fl = 355 + shift;
  const fr = 725 + shift;
  const ft = 420;
  const fb = 1090;

  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="hallGlow" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#CCFBF1" stopOpacity={0.34 * flickerDip} />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Ceiling in 1-point perspective */}
      <polygon points={`-140,0 1220,0 ${fr},${ft} ${fl},${ft}`} fill="#1E293B" stroke={INK} strokeWidth={STROKE} />
      {/* Left perspective corridor wall */}
      <polygon points={`-140,0 ${fl},${ft} ${fl},${fb} -140,1520`} fill="#334155" stroke={INK} strokeWidth={STROKE} />
      {/* Right perspective corridor wall */}
      <polygon points={`${fr},${ft} 1220,0 1220,1520 ${fr},${fb}`} fill="#283548" stroke={INK} strokeWidth={STROKE} />
      {/* Floor */}
      <polygon points={`-140,1520 ${fl},${fb} ${fr},${fb} 1220,1520 1220,1960 -140,1960`} fill="#475569" stroke={INK} strokeWidth={STROKE} />

      {/* Red Vintage Hallway Carpet Runner */}
      <polygon
        points={`${fl + 60},${fb} ${fr - 60},${fb} ${980 + shift * 1.4},1960 ${100 + shift * 1.4},1960`}
        fill="#7F1D1D"
        stroke={INK}
        strokeWidth={STROKE}
      />
      <polygon
        points={`${fl + 85},${fb} ${fr - 85},${fb} ${910 + shift * 1.4},1960 ${170 + shift * 1.4},1960`}
        fill="#991B1B"
        opacity="0.7"
      />

      {/* Far End Wall & Dark Doorway */}
      <rect x={fl} y={ft} width={fr - fl} height={fb - ft} fill="#0F172A" stroke={INK} strokeWidth={STROKE} />
      <rect x={fl + 105} y={ft + 210} width="160" height={fb - (ft + 210)} fill="#1E293B" stroke={INK} strokeWidth={STROKE} />
      {/* Green EXIT sign */}
      <rect x={fl + 130} y={ft + 90} width="110" height="44" rx="6" fill="#064E3B" stroke={INK} strokeWidth="3.5" />
      <text x={fl + 185} y={ft + 120} textAnchor="middle" fill="#4ADE80" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="22">
        SALIDA
      </text>

      {/* Perspective Apartment Doors (Left & Right walls) */}
      {/* Left front door 301 */}
      <polygon points={`${40 + shift * 0.7},420 ${210 + shift * 0.8},540 ${210 + shift * 0.8},1245 ${40 + shift * 0.7},1380`} fill="#7C2D12" stroke={INK} strokeWidth={STROKE} />
      <circle cx={180 + shift * 0.78} cy="920" r="10" fill="#FBBF24" stroke={INK} strokeWidth="3" />
      <text x={125 + shift * 0.75} y="650" fill="#FDE68A" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="34">301</text>

      {/* Left deeper door 303 */}
      <polygon points={`${260 + shift * 0.9},575 ${335 + shift * 0.95},630 ${335 + shift * 0.95},1120 ${260 + shift * 0.9},1195`} fill="#6B2710" stroke={INK} strokeWidth={STROKE} />

      {/* Right front door 302 */}
      <polygon points={`${1040 + shift * 0.7},420 ${870 + shift * 0.8},540 ${870 + shift * 0.8},1245 ${1040 + shift * 0.7},1380`} fill="#7C2D12" stroke={INK} strokeWidth={STROKE} />
      <circle cx={900 + shift * 0.78} cy="920" r="10" fill="#FBBF24" stroke={INK} strokeWidth="3" />
      <text x={925 + shift * 0.75} y="650" fill="#FDE68A" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="34">302</text>

      {/* Right deeper door 304 */}
      <polygon points={`${820 + shift * 0.9},575 ${745 + shift * 0.95},630 ${745 + shift * 0.95},1120 ${820 + shift * 0.9},1195`} fill="#6B2710" stroke={INK} strokeWidth={STROKE} />

      {/* Flickering Overhead Fluorescent Ceiling Fixtures */}
      {[
        { y: 120, w: 300, h: 24 },
        { y: 270, w: 200, h: 18 },
        { y: 375, w: 125, h: 12 },
      ].map((f, idx) => (
        <g key={idx} opacity={idx === 1 ? flickerDip : 0.9}>
          <rect x={540 + shift * (0.4 + idx * 0.2) - f.w / 2} y={f.y} width={f.w} height={f.h} rx="5" fill="#E0F2FE" stroke={INK} strokeWidth="3.5" />
        </g>
      ))}

      {/* Volumetric Fluorescent Light Wash */}
      <polygon points={`220,145 860,145 ${fr + 260},1600 ${fl - 260},1600`} fill="url(#hallGlow)" />

      {/* Eerie dark figure lurking at the far end if prop === 'shadow_corridor' */}
      {prop === 'shadow_corridor' && (
        <g transform={`translate(${fl + 185}, ${fb - 140})`}>
          <ellipse cx="0" cy="128" rx="44" ry="11" fill="rgba(0,0,0,0.6)" />
          <path d="M-28,0 Q0,-10 28,0 L34,125 L-34,125 Z" fill="#05060A" />
          <circle cx="0" cy="-42" r="32" fill="#05060A" />
          <circle cx="-11" cy="-46" r="4.5" fill="#FFFFFF" />
          <circle cx="11" cy="-46" r="4.5" fill="#FFFFFF" />
        </g>
      )}

      {/* Darkened flicker overlay */}
      {flickerDip < 0.5 && <rect x="0" y="0" width="1080" height="1920" fill="rgba(4,7,14,0.45)" />}
    </svg>
  );
};

// ==================== NEW SCENE 8: OFFICE (Puesto de vigilancia con monitores y teléfono rojo) ====================
const SecurityOfficeScene = ({ parallaxX, prop, localFrame }) => {
  const vx = 540 + parallaxX * 0.5;
  const lightsFlicker = prop === 'lights_flicker' && ((localFrame % 17) === 4 || (localFrame % 17) === 5);
  const phoneRinging = prop === 'red_phone_ring' || prop === 'red_phone_and_knock';
  const doorKnocking = prop === 'door_knock' || prop === 'red_phone_and_knock';
  const showCctvFigure = prop === 'cctv_figure' || prop === 'red_phone_ring' || prop === 'red_phone_and_knock';
  const clockText =
    prop === 'clock_0100' ? '01:00'
      : prop === 'lights_flicker' || prop === 'cctv_figure' ? '02:00'
        : prop === 'red_phone_ring' || prop === 'red_phone_and_knock' || prop === 'door_knock' ? '02:03'
          : '00:15';

  const phoneShake = phoneRinging ? Math.sin(localFrame * 3.4) * 7 : 0;
  const doorShake = doorKnocking ? Math.sin(localFrame * 2.8) * 5 : 0;

  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="officeLamp" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#99F6E4" stopOpacity={lightsFlicker ? 0.08 : 0.26} />
          <stop offset="100%" stopColor="#0F172A" stopOpacity="0" />
        </linearGradient>
      </defs>

      <CeramicTileFloor vx={vx} />
      <RoomWallsShell wallBack="#1E293B" wallSide="#111827" ceilingColor="#0F172A" baseboardColor="#334155" shiftX={parallaxX} />

      {/* Dark floor tint for night-shift mood */}
      <rect x="-120" y="1140" width="1320" height="820" fill="rgba(8, 15, 30, 0.55)" />

      {/* Heavy Reinforced Security Door on Back-Left */}
      <g transform={`translate(${175 + parallaxX * 0.48 + doorShake}, 460)`}>
        <rect x="-12" y="-12" width="214" height="692" rx="6" fill="#475569" stroke={INK} strokeWidth={STROKE} />
        <rect x="0" y="0" width="190" height="680" fill="#334155" stroke={INK} strokeWidth={STROKE} />
        {/* Frosted security glass window */}
        <rect x="28" y="42" width="134" height="195" rx="6" fill={doorKnocking ? '#3F1D2B' : '#0F172A'} stroke={INK} strokeWidth={STROKE} />
        {doorKnocking && (
          <g>
            {/* Dark silhouette pressed against frosted glass */}
            <circle cx="95" cy="128" r="38" fill="#05060A" opacity="0.88" />
            <path d="M46,236 Q95,168 144,236 Z" fill="#05060A" opacity="0.88" />
            <circle cx="82" cy="122" r="5" fill="#EF4444" />
            <circle cx="108" cy="122" r="5" fill="#EF4444" />
          </g>
        )}
        {/* Steel handle + deadbolt */}
        <rect x="144" y="340" width="28" height="14" rx="4" fill="#CBD5E1" stroke={INK} strokeWidth="3.5" />
        <circle cx="156" cy="306" r="10" fill="#FBBF24" stroke={INK} strokeWidth="3" />
        {/* Red knock impact waves */}
        {doorKnocking && [0, 1, 2].map((i) => {
          const p = (localFrame * 0.14 + i * 0.33) % 1;
          return (
            <circle
              key={i}
              cx="95"
              cy="280"
              r={45 + p * 120}
              fill="none"
              stroke="#EF4444"
              strokeWidth="7"
              opacity={1 - p}
            />
          );
        })}
      </g>

      {/* Wall Digital Security Clock + Pinned "3 REGLAS" Sheet */}
      <g transform={`translate(${435 + parallaxX * 0.45}, 295)`}>
        <rect x="0" y="0" width="215" height="84" rx="12" fill="#050811" stroke={INK} strokeWidth={STROKE} />
        <text
          x="107"
          y="60"
          textAnchor="middle"
          fill="#EF4444"
          fontFamily="'Consolas', 'Courier New', monospace"
          fontWeight="900"
          fontSize="52"
        >
          {clockText}
        </text>
      </g>

      {/* Pinned 3 RULES sheet on back-right wall */}
      <g transform={`translate(${715 + parallaxX * 0.45}, 325) rotate(3)`}>
        <rect x="0" y="0" width="165" height="215" rx="6" fill="#FEF3C7" stroke={INK} strokeWidth={STROKE} />
        <circle cx="82" cy="14" r="9" fill="#EF4444" stroke={INK} strokeWidth="3" />
        <text x="82" y="54" textAnchor="middle" fill="#DC2626" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="22">
          3 REGLAS
        </text>
        {[84, 122, 160].map((ly, i) => (
          <g key={ly}>
            <circle cx="24" cy={ly - 4} r="7" fill="#DC2626" />
            <line x1="40" y1={ly - 4} x2="144" y2={ly - 4} stroke="#1E293B" strokeWidth="6" strokeLinecap="round" />
            <line x1="40" y1={ly + 10} x2={118 + (i % 2) * 18} y2={ly + 10} stroke="#64748B" strokeWidth="4" strokeLinecap="round" />
          </g>
        ))}
      </g>

      {/* CCTV Monitor Bank on Back-Right Desk */}
      <g transform={`translate(${405 + parallaxX * 0.65}, 620)`}>
        {/* 2x2 Glowing Security Monitors */}
        {[
          { x: 0, y: 0, label: 'CAM 01', alert: false },
          { x: 240, y: 0, label: 'CAM 02', alert: showCctvFigure },
          { x: 0, y: 165, label: 'CAM 03', alert: false },
          { x: 240, y: 165, label: 'PASILLO', alert: showCctvFigure },
        ].map((m, idx) => (
          <g key={idx} transform={`translate(${m.x}, ${m.y})`}>
            <rect x="0" y="0" width="222" height="148" rx="10" fill="#0F172A" stroke={INK} strokeWidth={STROKE} />
            <rect x="14" y="14" width="194" height="120" rx="4" fill={m.alert ? '#3B0A16' : '#082F2E'} stroke={INK} strokeWidth="3" />
            {/* Scanlines */}
            {[34, 58, 82, 106].map((sy) => (
              <line key={sy} x1="16" y1={sy} x2="206" y2={sy} stroke={m.alert ? '#EF4444' : '#2DD4BF'} strokeWidth="2" opacity="0.22" />
            ))}
            {m.alert && (
              <g transform="translate(111, 86)">
                <circle cx="0" cy="-22" r="18" fill="#05060A" />
                <path d="M-24,44 Q0,-4 24,44 Z" fill="#05060A" />
                <circle cx="-6" cy="-24" r="3" fill="#FFFFFF" />
                <circle cx="6" cy="-24" r="3" fill="#FFFFFF" />
              </g>
            )}
            <text x="24" y="34" fill={m.alert ? '#FCA5A5' : '#5EEAD4'} fontFamily="'Consolas', monospace" fontWeight="900" fontSize="16">
              {m.label}
            </text>
            <circle cx="192" cy="28" r="5" fill={m.alert ? '#EF4444' : '#22C55E'} opacity={(localFrame % 20) < 12 ? 1 : 0.25} />
          </g>
        ))}
      </g>

      {/* Security Console Desk + ICONIC RED PHONE */}
      <g transform={`translate(${355 + parallaxX * 0.75}, 965)`}>
        <ellipse cx="290" cy="260" rx="310" ry="34" fill="rgba(0,0,0,0.45)" />
        <polygon points="20,0 560,0 595,62 -15,62" fill="#334155" stroke={INK} strokeWidth={STROKE} />
        <rect x="0" y="62" width="580" height="185" rx="8" fill="#1E293B" stroke={INK} strokeWidth={STROKE} />

        {/* THE RED PHONE (Teléfono rojo) */}
        <g transform={`translate(${435 + phoneShake}, -34)`}>
          {phoneRinging && [0, 1, 2].map((i) => {
            const p = (localFrame * 0.16 + i * 0.33) % 1;
            return (
              <path
                key={i}
                d={`M${-24 - p * 34},-8 q-12,18 0,36 M${114 + p * 34},-8 q12,18 0,36`}
                fill="none"
                stroke="#EF4444"
                strokeWidth="6"
                strokeLinecap="round"
                opacity={1 - p}
              />
            );
          })}
          {/* Phone base */}
          <path d="M8,46 L18,10 L74,10 L84,46 Z" fill="#DC2626" stroke={INK} strokeWidth={STROKE} strokeLinejoin="round" />
          {/* Rotary dial */}
          <circle cx="46" cy="30" r="13" fill="#FEF2F2" stroke={INK} strokeWidth="3" />
          {/* Phone handset */}
          <path
            d={`M-6,12 Q46,-16 98,12 L94,24 Q46,4 -2,24 Z`}
            fill="#EF4444"
            stroke={INK}
            strokeWidth={STROKE}
            transform={phoneRinging ? `translate(0, ${-6 - Math.abs(Math.sin(localFrame * 2.2)) * 8}) rotate(${Math.sin(localFrame * 3.1) * 9} 46 10)` : ''}
          />
        </g>
      </g>

      {/* Overhead Lamp Beam */}
      <polygon points="360,0 720,0 980,1520 100,1520" fill="url(#officeLamp)" />
      {lightsFlicker && <rect x="0" y="0" width="1080" height="1920" fill="rgba(4,7,14,0.55)" />}
    </svg>
  );
};

// ==================== NEW SCENE 9: POLICE STATION (Comisaría 2.5D) ====================
const PoliceStationScene = ({ parallaxX, localFrame }) => {
  const vx = 540 + parallaxX * 0.5;
  const redBlue = Math.sin(localFrame * 0.45) > 0;
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <CeramicTileFloor vx={vx} />
      <RoomWallsShell wallBack="#CBD5E1" wallSide="#94A3B8" ceilingColor="#E2E8F0" baseboardColor="#334155" shiftX={parallaxX} />

      {/* Precinct Sign */}
      <g transform={`translate(${355 + parallaxX * 0.45}, 275)`}>
        <rect x="0" y="0" width="370" height="76" rx="10" fill="#1D3557" stroke={INK} strokeWidth={STROKE} />
        <text x="185" y="51" textAnchor="middle" fill="#FFD166" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="38">
          COMISARÍA
        </text>
      </g>

      {/* Holding Cell Bars on Back-Left */}
      <g transform={`translate(${180 + parallaxX * 0.5}, 420)`}>
        <rect x="0" y="0" width="230" height="680" fill="#1E293B" stroke={INK} strokeWidth={STROKE} />
        {[34, 72, 110, 148, 186].map((bx) => (
          <rect key={bx} x={bx} y="0" width="14" height="680" fill="#94A3B8" stroke={INK} strokeWidth="3.5" />
        ))}
        <rect x="0" y="210" width="230" height="22" fill="#64748B" stroke={INK} strokeWidth={STROKE} />
      </g>

      {/* Precinct Window with Cruiser Glow */}
      <g transform={`translate(${660 + parallaxX * 0.45}, 400)`}>
        <rect x="0" y="0" width="225" height="260" rx="8" fill={redBlue ? '#FCA5A5' : '#93C5FD'} stroke={INK} strokeWidth={STROKE} />
        <line x1="112" y1="0" x2="112" y2="260" stroke={INK} strokeWidth={STROKE} />
        <line x1="0" y1="130" x2="225" y2="130" stroke={INK} strokeWidth={STROKE} />
      </g>

      {/* Police Reception Desk */}
      <g transform={`translate(${415 + parallaxX * 0.72}, 1015)`}>
        <ellipse cx="235" cy="230" rx="260" ry="30" fill="rgba(0,0,0,0.28)" />
        <polygon points="16,0 454,0 480,55 -10,55" fill="#475569" stroke={INK} strokeWidth={STROKE} />
        <rect x="0" y="55" width="470" height="165" rx="6" fill="#1D3557" stroke={INK} strokeWidth={STROKE} />
      </g>
    </svg>
  );
};

// ==================== NEW SCENE 10: SUPERMARKET (Góndolas en perspectiva 2.5D) ====================
const SupermarketScene = ({ parallaxX }) => {
  const vx = 540 + parallaxX * 0.45;
  const shift = parallaxX * 0.45;
  const shelfColors = ['#EF4444', '#F59E0B', '#3B82F6', '#10B981', '#EC4899', '#FBBF24'];

  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <CeramicTileFloor vx={vx} />
      {/* Bright Ceiling */}
      <polygon points={`-140,0 1220,0 ${760 + shift},340 ${320 + shift},340`} fill="#F8FAFC" stroke={INK} strokeWidth={STROKE} />
      {/* Back Freezer Wall */}
      <rect x={320 + shift} y="340" width="440" height="800" fill="#E0F2FE" stroke={INK} strokeWidth={STROKE} />
      {[0, 1, 2].map((c) => (
        <rect key={c} x={345 + shift + c * 135} y="440" width="118" height="630" rx="8" fill="#BAE6FD" stroke={INK} strokeWidth={STROKE} />
      ))}

      {/* Hanging Aisle Sign */}
      <g transform={`translate(${435 + shift}, 185)`}>
        <line x1="40" y1="-185" x2="40" y2="0" stroke={INK} strokeWidth="5" />
        <line x1="170" y1="-185" x2="170" y2="0" stroke={INK} strokeWidth="5" />
        <rect x="0" y="0" width="210" height="68" rx="10" fill="#16A34A" stroke={INK} strokeWidth={STROKE} />
        <text x="105" y="45" textAnchor="middle" fill="#FFFFFF" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="30">
          PASILLO 4
        </text>
      </g>

      {/* Left Perspective Gondola */}
      <polygon points={`-120,240 ${340 + shift},450 ${340 + shift},1180 -120,1480`} fill="#E2E8F0" stroke={INK} strokeWidth={STROKE} />
      {[0, 1, 2, 3].map((row) => {
        const yL = 420 + row * 235;
        const yR = 570 + row * 145;
        return (
          <g key={`l-${row}`}>
            <line x1="-120" y1={yL} x2={340 + shift} y2={yR} stroke={INK} strokeWidth="6" />
            {[0, 1, 2, 3].map((col) => {
              const t = 0.14 + col * 0.22;
              const bx = -120 + (340 + shift + 120) * t;
              const by = yL + (yR - yL) * t;
              const h = 105 * (1 - t * 0.45);
              const w = 66 * (1 - t * 0.45);
              return (
                <rect
                  key={col}
                  x={bx}
                  y={by - h}
                  width={w}
                  height={h}
                  rx="5"
                  fill={shelfColors[(row + col) % shelfColors.length]}
                  stroke={INK}
                  strokeWidth="3.5"
                />
              );
            })}
          </g>
        );
      })}

      {/* Right Perspective Gondola */}
      <polygon points={`1200,240 ${740 + shift},450 ${740 + shift},1180 1200,1480`} fill="#CBD5E1" stroke={INK} strokeWidth={STROKE} />
      {[0, 1, 2, 3].map((row) => {
        const yR = 420 + row * 235;
        const yL = 570 + row * 145;
        return (
          <g key={`r-${row}`}>
            <line x1="1200" y1={yR} x2={740 + shift} y2={yL} stroke={INK} strokeWidth="6" />
            {[0, 1, 2, 3].map((col) => {
              const t = 0.14 + col * 0.22;
              const bx = 1200 - (1200 - (740 + shift)) * t;
              const by = yR + (yL - yR) * t;
              const h = 105 * (1 - t * 0.45);
              const w = 66 * (1 - t * 0.45);
              return (
                <rect
                  key={col}
                  x={bx - w}
                  y={by - h}
                  width={w}
                  height={h}
                  rx="5"
                  fill={shelfColors[(row + col + 2) % shelfColors.length]}
                  stroke={INK}
                  strokeWidth="3.5"
                />
              );
            })}
          </g>
        );
      })}
    </svg>
  );
};

// ==================== NEW SCENE 11: CAR INTERIOR (Auto nocturno 2.5D) ====================
const CarInteriorBackScene = ({ parallaxX, localFrame }) => {
  const dashShift = (localFrame * 24) % 240;
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="carNight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#050A18" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
      </defs>

      {/* Windshield Night Highway View */}
      <rect x="0" y="0" width="1080" height="1350" fill="url(#carNight)" />
      {/* Moon */}
      <circle cx={780 + parallaxX * 0.15} cy="360" r="46" fill="#FEF3C7" stroke={INK} strokeWidth="3.5" />
      {/* Horizon city silhouettes */}
      <path d="M-40,760 L120,680 L230,720 L380,650 L540,730 L720,660 L900,710 L1120,670 L1120,920 L-40,920 Z" fill="#0F172A" />
      {/* Perspective Highway Road */}
      <polygon points={`460,820 620,820 1120,1360 -40,1360`} fill="#1E293B" stroke={INK} strokeWidth={STROKE} />
      {/* Animated passing road dashes */}
      {[0, 1, 2, 3].map((i) => {
        const y = 850 + ((i * 125 + dashShift) % 500);
        const h = 18 + (y - 850) * 0.12;
        return <rect key={i} x="532" y={y} width="16" height={h} rx="4" fill="#FBBF24" opacity="0.8" />;
      })}
      {/* Passing orange highway streetlamp glows */}
      {[0, 1].map((i) => {
        const p = ((localFrame * 0.045 + i * 0.5) % 1);
        const lx = 460 - p * 420;
        const rx = 620 + p * 420;
        const ly = 790 - p * 340;
        const r = 10 + p * 38;
        return (
          <g key={i} opacity={0.35 + p * 0.5}>
            <circle cx={lx} cy={ly} r={r} fill="#FDE047" />
            <circle cx={rx} cy={ly} r={r} fill="#FDE047" />
          </g>
        );
      })}

      {/* Car Seat Headrests behind Bruno */}
      <rect x="260" y="760" width="210" height="310" rx="48" fill="#1E293B" stroke={INK} strokeWidth={STROKE} />
      <rect x="610" y="790" width="200" height="290" rx="44" fill="#172033" stroke={INK} strokeWidth={STROKE} />

      {/* Car Roof Headliner & A-Pillars framing windshield */}
      <polygon points="-40,0 1120,0 1120,250 940,250 140,250 -40,250" fill="#0F172A" stroke={INK} strokeWidth={STROKE} />
      <polygon points="-40,180 155,220 70,1280 -40,1280" fill="#111827" stroke={INK} strokeWidth={STROKE} />
      <polygon points="1120,180 925,220 1010,1280 1120,1280" fill="#111827" stroke={INK} strokeWidth={STROKE} />

      {/* Rear-view Mirror */}
      <rect x="530" y="210" width="20" height="65" fill="#0F172A" stroke={INK} strokeWidth="3" />
      <rect x="420" y="265" width="240" height="72" rx="16" fill="#334155" stroke={INK} strokeWidth={STROKE} />
      <rect x="434" y="278" width="212" height="46" rx="8" fill="#0F172A" />
    </svg>
  );
};

const CarInteriorFrontOverlay = ({ localFrame }) => {
  const steerRot = Math.sin(localFrame * 0.08) * 6;
  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
      {/* Curved Cel-Shaded Dashboard */}
      <path d="M-40,1235 Q540,1155 1120,1235 L1120,1960 L-40,1960 Z" fill="#111827" stroke={INK} strokeWidth={STROKE + 1} />
      <path d="M-40,1295 Q540,1225 1120,1295 L1120,1960 L-40,1960 Z" fill="#1F2937" stroke={INK} strokeWidth={STROKE} />
      {/* Glowing Instrument Cluster (Speedometer & RPM) */}
      <rect x="190" y="1265" width="320" height="135" rx="28" fill="#050811" stroke={INK} strokeWidth={STROKE} />
      <circle cx="285" cy="1335" r="46" fill="#0F172A" stroke="#22D3EE" strokeWidth="4" />
      <line x1="285" y1="1335" x2="314" y2="1312" stroke="#EF4444" strokeWidth="5" strokeLinecap="round" />
      <circle cx="415" cy="1335" r="46" fill="#0F172A" stroke="#4ADE80" strokeWidth="4" />
      <line x1="415" y1="1335" x2="438" y2="1320" stroke="#FACC15" strokeWidth="5" strokeLinecap="round" />
      {/* Center Console Radio Screen */}
      <rect x="580" y="1305" width="235" height="120" rx="14" fill="#050811" stroke={INK} strokeWidth={STROKE} />
      <text x="698" y="1376" textAnchor="middle" fill="#4ADE80" fontFamily="'Consolas', monospace" fontWeight="900" fontSize="34">
        23:54
      </text>
      {/* Steering Wheel */}
      <g transform={`translate(350, 1455) rotate(${steerRot})`}>
        <circle cx="0" cy="0" r="175" fill="none" stroke={INK} strokeWidth="42" />
        <circle cx="0" cy="0" r="175" fill="none" stroke="#334155" strokeWidth="26" />
        <line x1="-160" y1="0" x2="160" y2="0" stroke="#1E293B" strokeWidth="28" />
        <line x1="0" y1="0" x2="0" y2="165" stroke="#1E293B" strokeWidth="30" />
        <circle cx="0" cy="0" r="56" fill="#1E293B" stroke={INK} strokeWidth={STROKE} />
      </g>
    </svg>
  );
};

// ==================== NEW SCENE 12: SUBWAY STATION (Estación subterránea 3 AM) ====================
const SubwayStationScene = ({ parallaxX, prop, localFrame }) => {
  const shift = parallaxX * 0.45;
  const flicker = ((localFrame % 29) === 9 || (localFrame % 29) === 10) ? 0.45 : 1;
  const trainGlow = 0.55 + 0.45 * Math.sin(localFrame * 0.25);

  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="subwayLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A7F3D0" stopOpacity={0.34 * flicker} />
          <stop offset="100%" stopColor="#050811" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Dark Tunnel Ceiling */}
      <polygon points={`-140,0 1220,0 ${760 + shift},430 ${260 + shift},430`} fill="#0F172A" stroke={INK} strokeWidth={STROKE} />
      {/* Left Tiled Station Wall */}
      <polygon points={`-140,0 ${310 + shift},430 ${310 + shift},1140 -140,1480`} fill="#334155" stroke={INK} strokeWidth={STROKE} />
      {/* Yellow/Red Subway Wall Stripe */}
      <polygon points={`-140,620 ${310 + shift},720 ${310 + shift},780 -140,715`} fill="#EAB308" stroke={INK} strokeWidth="3.5" />

      {/* Dark Right Tunnel & Subway Tracks */}
      <rect x={310 + shift} y="430" width="940" height="710" fill="#070B14" stroke={INK} strokeWidth={STROKE} />
      {/* Tunnel Archway & Glowing Train Headlights */}
      <path d={`M${450 + shift},1140 L${450 + shift},690 A170,170 0 0,1 ${790 + shift},690 L${790 + shift},1140 Z`} fill="#020409" stroke="#1E293B" strokeWidth="6" />
      {/* Perspective Rails */}
      <line x1={535 + shift} y1="1140" x2={890 + shift} y2="1960" stroke="#64748B" strokeWidth="10" />
      <line x1={685 + shift} y1="1140" x2={1220 + shift} y2="1960" stroke="#64748B" strokeWidth="10" />
      {/* Oncoming Ghost Train Headlights */}
      <g opacity={trainGlow}>
        <circle cx={565 + shift} cy="935" r="24" fill="#FEF08A" />
        <circle cx={675 + shift} cy="935" r="24" fill="#FEF08A" />
        <circle cx={620 + shift} cy="835" r="10" fill="#EF4444" />
      </g>

      {/* Station Concrete Platform & Yellow Tactile Safety Edge */}
      <polygon points={`-140,1480 ${310 + shift},1140 ${640 + shift},1140 ${940 + shift * 1.2},1960 -140,1960`} fill="#475569" stroke={INK} strokeWidth={STROKE} />
      <polygon points={`${580 + shift},1140 ${640 + shift},1140 ${940 + shift * 1.2},1960 ${820 + shift * 1.2},1960`} fill="#FACC15" stroke={INK} strokeWidth={STROKE} />

      {/* Hanging Subway Line Sign */}
      <g transform={`translate(${175 + shift * 0.7}, 235)`}>
        <line x1="40" y1="-235" x2="40" y2="0" stroke={INK} strokeWidth="6" />
        <line x1="290" y1="-235" x2="290" y2="0" stroke={INK} strokeWidth="6" />
        <rect x="0" y="0" width="330" height="84" rx="10" fill="#0F172A" stroke={INK} strokeWidth={STROKE} />
        <rect x="14" y="14" width="56" height="56" rx="8" fill="#EAB308" stroke={INK} strokeWidth="3" />
        <text x="42" y="54" textAnchor="middle" fill={INK} fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="34">H</text>
        <text x="200" y="53" textAnchor="middle" fill="#FFFFFF" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="30">
          {prop === 'nameless_station' ? '---' : 'ÚLTIMO 03:00'}
        </text>
      </g>

      {/* Overhead Flickering Fluorescent Tubes */}
      <rect x={360 + shift * 0.5} y="105" width="340" height="22" rx="6" fill="#CCFBF1" stroke={INK} strokeWidth="3.5" opacity={flicker} />
      <polygon points={`320,127 740,127 ${860 + shift},1640 ${40 + shift},1640`} fill="url(#subwayLight)" />
      {flicker < 0.5 && <rect x="0" y="0" width="1080" height="1920" fill="rgba(4,7,14,0.42)" />}
    </svg>
  );
};

// ==================== NEW SCENE 13: GAS STATION (Estación de servicio en ruta nocturna) ====================
const GasStationScene = ({ parallaxX, localFrame }) => {
  const shift = parallaxX * 0.45;
  const flicker = ((localFrame % 33) === 14 || (localFrame % 33) === 15) ? 0.58 : 1;

  return (
    <svg width="1080" height="1920" viewBox="0 0 1080 1920" style={{ position: 'absolute', inset: 0 }}>
      <defs>
        <linearGradient id="gasSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#040814" />
          <stop offset="65%" stopColor="#0F172A" />
          <stop offset="100%" stopColor="#1E293B" />
        </linearGradient>
        <linearGradient id="canopyLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF9C3" stopOpacity={0.36 * flicker} />
          <stop offset="100%" stopColor="#FEF9C3" stopOpacity="0" />
        </linearGradient>
      </defs>

      <rect x="-140" y="0" width="1360" height="1140" fill="url(#gasSky)" />
      {/* Stars & Distant Desert Horizon */}
      {[[120, 120], [310, 85], [640, 110], [880, 145], [960, 75]].map(([sx, sy], i) => (
        <circle key={i} cx={sx} cy={sy} r="3.5" fill="#E2E8F0" opacity="0.85" />
      ))}
      <path d="M-140,1040 Q220,970 540,1020 T1220,1010 L1220,1150 L-140,1150 Z" fill="#0B1120" />

      {/* Convenience Store Kiosk in Back */}
      <g transform={`translate(${120 + shift * 0.55}, 660)`}>
        <rect x="0" y="0" width="380" height="440" rx="8" fill="#1E293B" stroke={INK} strokeWidth={STROKE} />
        <rect x="28" y="88" width="210" height="200" rx="6" fill="#FEF3C7" opacity="0.58" stroke={INK} strokeWidth={STROKE} />
        <rect x="260" y="130" width="96" height="310" rx="4" fill="#334155" stroke={INK} strokeWidth={STROKE} />
        <rect x="20" y="20" width="160" height="42" rx="6" fill="#DC2626" stroke={INK} strokeWidth="3.5" />
        <text x="100" y="49" textAnchor="middle" fill="#FFFFFF" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="24">24 HS</text>
      </g>

      {/* Asphalt Forecourt */}
      <rect x="-140" y="1100" width="1360" height="860" fill="#1E293B" stroke={INK} strokeWidth={STROKE} />
      <polygon points={`-140,1360 1220,1360 1220,1960 -140,1960`} fill="#0F172A" stroke={INK} strokeWidth={STROKE} />
      {[120, 440, 760, 1060].map((dx, i) => (
        <rect key={i} x={dx + parallaxX * 0.9 - 65} y="1600" width="130" height="20" rx="5" fill="#FBBF24" opacity="0.6" />
      ))}

      {/* Overhanging Gas Canopy Roof & Volumetric Light */}
      <g transform={`translate(${shift * 0.7}, 0)`}>
        {/* Canopy Light Wash */}
        <polygon points="85,430 1005,430 1120,1450 -40,1450" fill="url(#canopyLight)" />
        {/* Support Pillars */}
        <rect x="210" y="430" width="34" height="710" fill="#CBD5E1" stroke={INK} strokeWidth={STROKE} />
        <rect x="840" y="430" width="34" height="710" fill="#CBD5E1" stroke={INK} strokeWidth={STROKE} />
        {/* Canopy Fascia */}
        <rect x="55" y="325" width="970" height="110" rx="10" fill="#DC2626" stroke={INK} strokeWidth={STROKE} />
        <rect x="55" y="405" width="970" height="30" fill="#FACC15" stroke={INK} strokeWidth="3.5" />
        <text x="540" y="390" textAnchor="middle" fill="#FFFFFF" fontFamily="'Arial Black', sans-serif" fontWeight="900" fontSize="48" letterSpacing="3">
          RUTA 9 · KM 66
        </text>
      </g>

      {/* 2.5D Fuel Pumps */}
      {[655, 815].map((px) => (
        <g key={px} transform={`translate(${px + parallaxX * 0.78}, 865)`}>
          <ellipse cx="52" cy="282" rx="68" ry="16" fill="rgba(0,0,0,0.45)" />
          <rect x="0" y="0" width="104" height="275" rx="12" fill="#EF4444" stroke={INK} strokeWidth={STROKE} />
          <rect x="14" y="24" width="76" height="74" rx="6" fill="#050811" stroke={INK} strokeWidth="3.5" />
          <text x="52" y="70" textAnchor="middle" fill="#4ADE80" fontFamily="'Consolas', monospace" fontWeight="900" fontSize="24">00.00</text>
          <path d="M104,95 Q138,145 104,210" fill="none" stroke={INK} strokeWidth="10" strokeLinecap="round" />
        </g>
      ))}
    </svg>
  );
};

export const Stage25D = ({
  env = 'office',
  camera = 'pan-right',
  prop = null,
  localFrame = 0,
  durationInFrames = 66,
  focusX = 540,
  focusY = 980,
  renderBackProps,
  renderActors,
  renderFrontProps,
}) => {
  return (
    <CameraRig
      camera={camera}
      localFrame={localFrame}
      durationInFrames={durationInFrames}
      focusX={focusX}
      focusY={focusY}
    >
      {({ parallaxX }) => (
        <AbsoluteFill>
          {env === 'bedroom' && <BedroomScene parallaxX={parallaxX} prop={prop} localFrame={localFrame} />}
          {env === 'living_room' && <LivingRoomScene parallaxX={parallaxX} prop={prop} localFrame={localFrame} />}
          {env === 'kitchen_hall' && <KitchenHallScene parallaxX={parallaxX} prop={prop} localFrame={localFrame} />}
          {env === 'ministry_office' && <MinistryOfficeScene parallaxX={parallaxX} prop={prop} localFrame={localFrame} />}
          {env === 'house_front_street' && (
            <HouseFrontStreetScene parallaxX={parallaxX} prop={prop} localFrame={localFrame} />
          )}
          {env === 'street-night' && <StreetNightScene parallaxX={parallaxX} localFrame={localFrame} />}
          {env === 'apartment-hallway' && (
            <ApartmentHallwayScene parallaxX={parallaxX} prop={prop} localFrame={localFrame} />
          )}
          {env === 'office' && <SecurityOfficeScene parallaxX={parallaxX} prop={prop} localFrame={localFrame} />}
          {env === 'police-station' && <PoliceStationScene parallaxX={parallaxX} localFrame={localFrame} />}
          {env === 'supermarket' && <SupermarketScene parallaxX={parallaxX} />}
          {env === 'car-interior' && <CarInteriorBackScene parallaxX={parallaxX} localFrame={localFrame} />}
          {env === 'subway-station' && (
            <SubwayStationScene parallaxX={parallaxX} prop={prop} localFrame={localFrame} />
          )}
          {env === 'gas-station' && <GasStationScene parallaxX={parallaxX} localFrame={localFrame} />}

          {/* Back-layer stage props */}
          {renderBackProps && renderBackProps({ parallaxX, localFrame })}

          {/* Mid-foreground Character Layer with stronger parallax */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `translateX(${env === 'car-interior' ? parallaxX * 0.35 : parallaxX * 0.95}px)`,
            }}
          >
            {renderActors && renderActors({ parallaxX, localFrame })}
          </div>

          {/* Car dashboard foreground layer so Bruno sits inside the vehicle */}
          {env === 'car-interior' && <CarInteriorFrontOverlay localFrame={localFrame} />}

          {/* Front-layer stage props */}
          {renderFrontProps && renderFrontProps({ parallaxX, localFrame })}
        </AbsoluteFill>
      )}
    </CameraRig>
  );
};
