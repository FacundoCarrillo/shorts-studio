import React from 'react';
import { AbsoluteFill, interpolate, spring, useVideoConfig } from 'remotion';

const INK = '#111318';
const STROKE = 4.5;

/**
 * Dynamic 2.5D Camera Controller using Remotion interpolate & spring.
 * Supports: 'pan-left', 'pan-right', 'crash-zoom-in', 'low-angle', 'camera-shake'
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

  if (camera === 'pan-left') {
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

      {/* THE PAINTED PARKING BOX ("VIP-00X") IN 3D STREET PERSPECTIVE */}
      {prop !== 'stolen_outline' && (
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

export const Stage25D = ({
  env = 'living_room',
  camera = 'pan-right',
  prop = null,
  localFrame = 0,
  durationInFrames = 66,
  focusX = 540,
  focusY = 980,
  renderActors,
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

          {/* Mid-foreground Character Layer with stronger parallax */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              transform: `translateX(${parallaxX * 0.95}px)`,
            }}
          >
            {renderActors && renderActors({ parallaxX, localFrame })}
          </div>
        </AbsoluteFill>
      )}
    </CameraRig>
  );
};
