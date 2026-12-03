import React from 'react';
import { useCurrentFrame } from 'remotion';

const INK = '#0D0F14';
const STROKE = 4.2; // Crisp 4px thick black cel-shaded outline

// BRUNO — protagonista fijo del canal. NO modificar estos valores entre videos (ver CHARACTER.md).
const BRUNO_STYLE = {
  torso: '#E76F51', // remera coral/naranja
  torsoShadow: '#C45135',
  pants: '#4A5568',
  shoes: '#72EFDD', // pantuflas celestes
  collar: '#F4A261',
};

const SUIT_STYLE = {
  torso: '#2F3E46',
  torsoShadow: '#1F2A30',
  pants: '#1B2428',
  shoes: '#111318',
  tie: '#E63946',
};

const ROLE_STYLES = {
  bruno: BRUNO_STYLE,
  dad: BRUNO_STYLE, // alias legacy
  banker: { ...SUIT_STYLE, tie: '#2A9D8F' },
  boss: SUIT_STYLE,
  minister: SUIT_STYLE,
  police: {
    torso: '#1D3557',
    torsoShadow: '#12233C',
    pants: '#14213D',
    shoes: '#111318',
    badge: true,
    cap: true,
  },
  thief: {
    torso: '#2B2D42',
    torsoShadow: '#1A1C29',
    pants: '#161822',
    shoes: '#0D0F14',
    balaclava: true,
    stripes: true,
  },
  reporter: {
    torso: '#E9C46A',
    torsoShadow: '#C9A248',
    pants: '#264653',
    shoes: '#1D242B',
    pressBadge: true,
  },
  manager: {
    torso: '#3D5A80',
    torsoShadow: '#293D57',
    pants: '#1D2D44',
    shoes: '#111318',
    tie: '#98C1D9',
  },
  shadow: {
    torso: '#0B0D14',
    torsoShadow: '#05060A',
    pants: '#0B0D14',
    shoes: '#05060A',
    shadowEntity: true,
  },
};

export const Character25D = ({
  role = 'bruno',
  x = 540,
  y = 1230,
  scale = 1,
  emotion = 'neutral',
  action = 'idle',
  flip = false,
  actorIndex = 0,
  frozenFrame = null,
}) => {
  const currentFrame = useCurrentFrame();
  const frame = frozenFrame !== null ? frozenFrame : currentFrame;
  const style = ROLE_STYLES[role] || ROLE_STYLES.bruno;
  const isBruno = role === 'bruno' || role === 'dad';
  const phase = actorIndex * 1.9;

  // 1. Constant idle breathing bounce + action walk/panic bob
  const isMoving = action === 'walking' || action === 'sneaking' || action === 'stealing';
  const isPanicking = action === 'panicking';
  const breathY = Math.sin(frame * 0.22 + phase) * 4.5;
  const walkBob = isMoving ? Math.abs(Math.sin(frame * 0.48 + phase)) * -14 : 0;
  const panicJitterX = isPanicking ? Math.sin(frame * 1.7 + phase) * 4 : 0;

  // 2. Automatic natural blink every ~82 frames (3 frames closed)
  const isBlinking = ((frame + actorIndex * 29) % 82) < 3 && emotion !== 'shocked';

  // 3. Articulated Limb Angles (degrees) based on action
  const swing = Math.sin(frame * 0.48 + phase);
  let leftHip = -6;
  let rightHip = 6;
  let leftKnee = 4;
  let rightKnee = -4;

  let leftShoulder = 24;
  let leftElbow = 16;
  let rightShoulder = -24;
  let rightElbow = -16;

  if (action === 'walking') {
    leftHip = swing * 28;
    rightHip = -swing * 28;
    leftKnee = Math.max(0, -swing * 22);
    rightKnee = Math.max(0, swing * 22);
    leftShoulder = -swing * 26;
    rightShoulder = swing * 26;
  } else if (action === 'sneaking') {
    leftHip = swing * 34 - 10;
    rightHip = -swing * 34 + 10;
    leftKnee = 26;
    rightKnee = 22;
    leftShoulder = -35;
    leftElbow = -45;
    rightShoulder = 40;
    rightElbow = 55;
  } else if (action === 'panicking') {
    const wave = Math.sin(frame * 0.95 + phase) * 22;
    leftShoulder = 145 + wave;
    leftElbow = 25;
    rightShoulder = -145 - wave;
    rightElbow = -25;
    leftHip = -12;
    rightHip = 12;
  } else if (action === 'pointing') {
    leftShoulder = 20;
    leftElbow = 18;
    rightShoulder = -95 + Math.sin(frame * 0.35) * 6;
    rightElbow = -6;
  } else if (action === 'painting' || action === 'holding_roller') {
    const strokeMove = action === 'painting' ? Math.sin(frame * 0.55) * 26 : 6;
    rightShoulder = -72 + strokeMove;
    rightElbow = -28;
    leftShoulder = 28;
  } else if (action === 'guarding') {
    leftShoulder = 38;
    leftElbow = -68;
    rightShoulder = -38;
    rightElbow = 68;
  } else if (action === 'blocking') {
    rightShoulder = -92;
    rightElbow = 0;
    leftShoulder = 35;
    leftElbow = -50;
  } else if (action === 'stamping') {
    const slam = Math.abs(Math.sin(frame * 0.55)) * 48;
    rightShoulder = -105 + slam;
    rightElbow = -35 + slam * 0.4;
  } else if (action === 'celebrating') {
    const cheer = Math.sin(frame * 0.5) * 14;
    leftShoulder = 140 + cheer;
    rightShoulder = -140 - cheer;
  } else if (action === 'coffee' || action === 'mic' || action === 'phone' || action === 'holding_rules') {
    rightShoulder = -58;
    rightElbow = -62;
  } else if (action === 'flashlight') {
    rightShoulder = -88 + Math.sin(frame * 0.25) * 6;
    rightElbow = -10;
    leftShoulder = 24;
  } else if (action === 'hiding') {
    leftHip = -26;
    rightHip = 26;
    leftKnee = 45;
    rightKnee = -45;
    leftShoulder = 135;
    leftElbow = 55;
    rightShoulder = -135;
    rightElbow = -55;
  } else if (action === 'signing') {
    rightShoulder = -78 + Math.sin(frame * 0.9) * 8;
    rightElbow = -30 + Math.cos(frame * 0.9) * 6;
    leftShoulder = 30;
  } else if (action === 'stealing') {
    leftHip = swing * 34 - 10;
    rightHip = -swing * 34 + 10;
    leftKnee = 26;
    rightKnee = 22;
    leftShoulder = -35;
    leftElbow = -45;
    rightShoulder = -150;
    rightElbow = -10;
  }

  // Facial Expression Geometry (`neutral`, `happy`, `smirk`, `confused`, `exhausted`, `paranoid`, `shocked`, `angry`)
  const renderFace = () => {
    const pupilJitterX = emotion === 'shocked' ? Math.sin(frame * 1.9) * 2.2 : 0;
    const pupilJitterY = emotion === 'shocked' ? Math.cos(frame * 2.3) * 2.2 : 0;

    let pupilR = 6.5;
    let pupilOffsetX = 3;
    let pupilOffsetY = 0;
    if (emotion === 'shocked') {
      pupilR = 3.8;
      pupilOffsetX = pupilJitterX;
      pupilOffsetY = pupilJitterY;
    } else if (emotion === 'paranoid') {
      // Pupilas que miran de lado a lado sin parar
      pupilR = 4.6;
      pupilOffsetX = Math.sin(frame * 0.45) > 0 ? 7 : -7;
      pupilOffsetY = 1;
    } else if (emotion === 'confused') {
      pupilOffsetX = 7;
      pupilOffsetY = -2;
    } else if (emotion === 'angry') {
      pupilR = 5.2;
      pupilOffsetX = 3;
    } else if (emotion === 'exhausted') {
      pupilOffsetY = 4;
    } else if (emotion === 'smirk') {
      pupilOffsetX = 5;
    }

    return (
      <g>
        {/* OJERAS (exhausted / paranoid) */}
        {(emotion === 'exhausted' || emotion === 'paranoid') && (
          <g>
            <path d="M-40,4 Q-24,19 -8,4" fill="none" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
            <path d="M8,4 Q24,19 40,4" fill="none" stroke="#64748B" strokeWidth="5" strokeLinecap="round" />
            <path d="M-36,10 Q-24,22 -12,10" fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M12,10 Q24,22 36,10" fill="none" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          </g>
        )}

        {/* EYES & AUTOMATIC BLINK */}
        {isBlinking ? (
          <g>
            <path d="M-38,-6 Q-24,2 -10,-6" fill="none" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
            <path d="M10,-6 Q24,2 38,-6" fill="none" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
          </g>
        ) : (
          <g>
            {/* Left & Right Sclera */}
            <ellipse
              cx="-24"
              cy="-8"
              rx={emotion === 'shocked' ? 16 : 13.5}
              ry={emotion === 'shocked' ? 20 : 15}
              fill="#FFFFFF"
              stroke={INK}
              strokeWidth={STROKE}
            />
            <ellipse
              cx="24"
              cy="-8"
              rx={emotion === 'shocked' ? 16 : 13.5}
              ry={emotion === 'shocked' ? 20 : 15}
              fill="#FFFFFF"
              stroke={INK}
              strokeWidth={STROKE}
            />
            {/* Pupils */}
            <circle cx={-24 + pupilOffsetX} cy={-8 + pupilOffsetY} r={pupilR} fill={INK} />
            <circle cx={24 + pupilOffsetX} cy={-8 + pupilOffsetY} r={pupilR} fill={INK} />
            {/* Tiny eye specular catchlight */}
            <circle cx={-26 + pupilOffsetX} cy={-11 + pupilOffsetY} r="2.2" fill="#FFFFFF" />
            <circle cx={22 + pupilOffsetX} cy={-11 + pupilOffsetY} r="2.2" fill="#FFFFFF" />

            {/* Heavy Drooping Eyelids for Exhausted / Smirk */}
            {(emotion === 'exhausted' || emotion === 'smirk') && (
              <g>
                <path
                  d="M-38,-10 L-10,-10 A14,14 0 0,0 -38,-10 Z"
                  fill="#E2E8F0"
                  stroke={INK}
                  strokeWidth="3.5"
                />
                <path
                  d="M10,-10 L38,-10 A14,14 0 0,0 10,-10 Z"
                  fill="#E2E8F0"
                  stroke={INK}
                  strokeWidth="3.5"
                />
                <line x1="-38" y1="-9" x2="-10" y2="-9" stroke={INK} strokeWidth={STROKE} />
                <line x1="10" y1="-9" x2="38" y2="-9" stroke={INK} strokeWidth={STROKE} />
              </g>
            )}
          </g>
        )}

        {/* EYEBROWS PER EMOTION */}
        {emotion === 'neutral' && (
          <g>
            <path d="M-38,-28 Q-24,-34 -10,-28" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <path d="M10,-28 Q24,-34 38,-28" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          </g>
        )}
        {emotion === 'confused' && (
          <g>
            <path d="M-38,-24 L-10,-19" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M10,-34 Q25,-46 40,-31" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          </g>
        )}
        {emotion === 'angry' && (
          <g>
            <path d="M-40,-32 L-9,-17" fill="none" stroke={INK} strokeWidth="6.5" strokeLinecap="round" />
            <path d="M40,-32 L9,-17" fill="none" stroke={INK} strokeWidth="6.5" strokeLinecap="round" />
          </g>
        )}
        {emotion === 'exhausted' && (
          <g>
            <path d="M-38,-23 L-11,-28" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
            <path d="M38,-23 L11,-28" fill="none" stroke={INK} strokeWidth="5" strokeLinecap="round" />
          </g>
        )}
        {emotion === 'shocked' && (
          <g>
            <path d="M-40,-38 Q-24,-50 -8,-38" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M8,-38 Q24,-50 40,-38" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
            {/* Sweat drop */}
            <path
              d="M52,-22 Q59,-6 52,2 Q45,-6 52,-22 Z"
              fill="#72EFDD"
              stroke={INK}
              strokeWidth="3"
            />
          </g>
        )}
        {emotion === 'smirk' && (
          <g>
            <path d="M-38,-26 L-10,-24" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M10,-33 Q26,-43 40,-29" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          </g>
        )}
        {emotion === 'happy' && (
          <g>
            <path d="M-40,-30 Q-24,-42 -8,-30" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M8,-30 Q24,-42 40,-30" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
          </g>
        )}
        {emotion === 'paranoid' && (
          <g>
            {/* Cejas preocupadas (subidas en el centro) */}
            <path d="M-40,-24 L-10,-34" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M40,-24 L10,-34" fill="none" stroke={INK} strokeWidth="5.5" strokeLinecap="round" />
            <path d="M52,-22 Q59,-6 52,2 Q45,-6 52,-22 Z" fill="#72EFDD" stroke={INK} strokeWidth="3" />
          </g>
        )}

        {/* MOUTH PER EMOTION */}
        {emotion === 'happy' && (
          <path d="M-24,18 Q0,48 24,18 Z" fill="#7F1D1D" stroke={INK} strokeWidth={STROKE} strokeLinejoin="round" />
        )}
        {emotion === 'paranoid' && (
          <path d="M-20,30 L-12,24 L-4,30 L4,24 L12,30 L20,24" fill="none" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" strokeLinejoin="round" />
        )}
        {emotion === 'neutral' && (
          <path d="M-14,26 Q0,33 15,25" fill="none" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
        )}
        {emotion === 'confused' && (
          <path d="M-18,28 Q-6,21 4,29 T20,25" fill="none" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
        )}
        {emotion === 'exhausted' && (
          <path d="M-16,31 Q0,22 16,31" fill="none" stroke={INK} strokeWidth={STROKE} strokeLinecap="round" />
        )}
        {emotion === 'smirk' && (
          <path d="M-12,26 Q8,32 24,16" fill="none" stroke={INK} strokeWidth="4.8" strokeLinecap="round" />
        )}
        {emotion === 'shocked' && (
          <ellipse cx="2" cy="30" rx="13" ry="18" fill="#7F1D1D" stroke={INK} strokeWidth={STROKE} />
        )}
        {emotion === 'angry' && (
          <g>
            <rect x="-20" y="20" width="40" height="20" rx="7" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
            <line x1="-18" y1="30" x2="18" y2="30" stroke={INK} strokeWidth="3" />
          </g>
        )}
      </g>
    );
  };

  return (
    <div
      style={{
        position: 'absolute',
        left: x - 180,
        top: y - 470,
        width: 360,
        height: 540,
        transformOrigin: '180px 470px',
        transform: `translate(${panicJitterX}px, ${walkBob}px) scale(${flip ? -scale : scale}, ${scale})`,
        pointerEvents: 'none',
      }}
    >
      <svg width="360" height="540" viewBox="0 0 360 540" style={{ overflow: 'visible' }}>
        {/* Projected Ground Shadow */}
        <ellipse cx="180" cy="482" rx="74" ry="18" fill="rgba(8, 12, 22, 0.36)" />

        {/* ==================== ARTICULATED LEGS ==================== */}
        {/* Left Leg */}
        <g transform="translate(154, 345)">
          <g transform={`rotate(${leftHip})`}>
            <line x1="0" y1="0" x2="0" y2="66" stroke={INK} strokeWidth="22" strokeLinecap="round" />
            <line x1="0" y1="0" x2="0" y2="66" stroke={style.pants} strokeWidth="13" strokeLinecap="round" />
            <g transform={`translate(0, 66) rotate(${leftKnee})`}>
              <line x1="0" y1="0" x2="0" y2="62" stroke={INK} strokeWidth="20" strokeLinecap="round" />
              <line x1="0" y1="0" x2="0" y2="62" stroke={style.pants} strokeWidth="11.5" strokeLinecap="round" />
              <ellipse cx="10" cy="66" rx="22" ry="11" fill={style.shoes} stroke={INK} strokeWidth={STROKE} />
            </g>
          </g>
        </g>

        {/* Right Leg */}
        <g transform="translate(206, 345)">
          <g transform={`rotate(${rightHip})`}>
            <line x1="0" y1="0" x2="0" y2="66" stroke={INK} strokeWidth="22" strokeLinecap="round" />
            <line x1="0" y1="0" x2="0" y2="66" stroke={style.pants} strokeWidth="13" strokeLinecap="round" />
            <g transform={`translate(0, 66) rotate(${rightKnee})`}>
              <line x1="0" y1="0" x2="0" y2="62" stroke={INK} strokeWidth="20" strokeLinecap="round" />
              <line x1="0" y1="0" x2="0" y2="62" stroke={style.pants} strokeWidth="11.5" strokeLinecap="round" />
              <ellipse cx="12" cy="66" rx="22" ry="11" fill={style.shoes} stroke={INK} strokeWidth={STROKE} />
            </g>
          </g>
        </g>

        {/* ==================== BREATHING UPPER BODY + HEAD ==================== */}
        <g transform={`translate(0, ${breathY})`}>
          {/* Back (Left) Articulated Arm */}
          <g transform="translate(128, 224)">
            <g transform={`rotate(${leftShoulder})`}>
              <line x1="0" y1="0" x2="0" y2="62" stroke={INK} strokeWidth="13" strokeLinecap="round" />
              <g transform={`translate(0, 62) rotate(${leftElbow})`}>
                <line x1="0" y1="0" x2="0" y2="56" stroke={INK} strokeWidth="12" strokeLinecap="round" />
                <circle cx="0" cy="60" r="12" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
              </g>
            </g>
          </g>

          {/* Thief Loot / Stolen White Line Frame on Back (solo acción legacy 'sneaking') */}
          {role === 'thief' && action === 'sneaking' && (
            <g transform="translate(82, 205) rotate(-18)">
              <rect x="0" y="0" width="66" height="128" rx="6" fill="rgba(255,255,255,0.2)" stroke="#FFFFFF" strokeWidth="9" />
              <rect x="0" y="0" width="66" height="128" rx="6" fill="none" stroke={INK} strokeWidth="3.5" />
            </g>
          )}

          {/* Stylized Cel-Shaded Torso */}
          <path
            d="M132,208 Q180,198 228,208 L238,348 Q180,358 122,348 Z"
            fill={style.torso}
            stroke={INK}
            strokeWidth={STROKE}
            strokeLinejoin="round"
          />
          {/* Cel-Shaded Shadow Side on Torso */}
          <path d="M132,210 L156,207 L148,349 L124,347 Z" fill={style.torsoShadow} />

          {/* Burglar Horizontal Stripes */}
          {style.stripes && (
            <g>
              {[238, 268, 298, 326].map((sy) => (
                <line key={sy} x1="128" y1={sy} x2="232" y2={sy} stroke="#94A3B8" strokeWidth="9" />
              ))}
            </g>
          )}

          {/* Police Belt & Gold Badge */}
          {style.badge && (
            <g>
              <rect x="122" y="324" width="116" height="18" fill="#0D0F14" />
              <rect x="169" y="322" width="22" height="22" rx="3" fill="#FFD166" stroke={INK} strokeWidth="3" />
              <polygon
                points="204,236 211,248 224,250 214,260 217,273 204,266 191,273 194,260 184,250 197,248"
                fill="#FFD166"
                stroke={INK}
                strokeWidth="3"
              />
            </g>
          )}

          {/* Minister Suit Tie */}
          {style.tie && (
            <g>
              <polygon points="164,206 196,206 180,248" fill="#FFFFFF" stroke={INK} strokeWidth="3" />
              <polygon points="175,216 185,216 190,305 180,322 170,305" fill={style.tie} stroke={INK} strokeWidth="3.2" />
            </g>
          )}

          {/* Reporter Press Card */}
          {style.pressBadge && (
            <g>
              <path d="M162,208 L180,265 L198,208" fill="none" stroke={INK} strokeWidth="3.5" />
              <rect x="164" y="262" width="32" height="40" rx="4" fill="#FFFFFF" stroke={INK} strokeWidth="3.2" />
              <rect x="168" y="268" width="24" height="10" fill="#E63946" />
            </g>
          )}

          {/* Re-stroke Torso Border cleanly on top of clothing details */}
          <path
            d="M132,208 Q180,198 228,208 L238,348 Q180,358 122,348 Z"
            fill="none"
            stroke={INK}
            strokeWidth={STROKE}
            strokeLinejoin="round"
          />

          {/* ==================== ROUND WHITE CEL-SHADED HEAD (4px Black Outline) ==================== */}
          <g transform="translate(180, 128)">
            {style.shadowEntity ? (
              <g>
                <circle cx="0" cy="0" r="72" fill="#0B0D14" stroke="#000000" strokeWidth={STROKE} />
                <ellipse cx="-24" cy="-8" rx="11" ry="7" fill="#FFFFFF" />
                <ellipse cx="24" cy="-8" rx="11" ry="7" fill="#FFFFFF" />
              </g>
            ) : (
              <>
                {/* Base White Round Head */}
                <circle cx="0" cy="0" r="72" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
                {/* 2.5D Cel-Shaded Crescent Shadow on Left Side */}
                <path
                  d="M-48,-52 A70,70 0 0,0 -42,56 A62,68 0 0,1 -48,-52 Z"
                  fill="#DCE4EE"
                />

                {/* THIEF BALACLAVA (Pasamontañas negro con abertura de ojos y boca) */}
                {style.balaclava && (
                  <g>
                    <circle cx="0" cy="0" r="72" fill="#1C1F2A" stroke={INK} strokeWidth={STROKE} />
                    {/* Top knit rib */}
                    <ellipse cx="0" cy="-72" rx="16" ry="9" fill="#1C1F2A" stroke={INK} strokeWidth={STROKE} />
                    {/* Eye Mask Cutout */}
                    <rect x="-52" y="-36" width="104" height="46" rx="22" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
                    {/* Mouth Cutout */}
                    <ellipse cx="2" cy="29" rx="28" ry="20" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
                  </g>
                )}

                {/* Dynamic Facial Expression */}
                {renderFace()}
              </>
            )}

            {/* BRUNO — MECHÓN FIJO (no modificar entre videos) */}
            {isBruno && (
              <path
                d="M-22,-70 Q-28,-94 -8,-84 Q2,-102 14,-82 Q32,-92 24,-69"
                fill="none"
                stroke={INK}
                strokeWidth="6"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}

            {/* POLICE PEAKED CAP */}
            {style.cap && (
              <g transform="translate(0, -60)">
                <path
                  d="M-66,8 L-56,-34 Q0,-56 58,-34 L66,8 Z"
                  fill="#1D3557"
                  stroke={INK}
                  strokeWidth={STROKE}
                  strokeLinejoin="round"
                />
                {/* Cap Visor */}
                <path d="M-58,8 Q16,26 82,4 Q54,-6 -58,8 Z" fill="#0D0F14" stroke={INK} strokeWidth={STROKE} />
                {/* Gold Cap Emblem */}
                <circle cx="4" cy="-16" r="12" fill="#FFD166" stroke={INK} strokeWidth="3.2" />
              </g>
            )}

            {/* EMOTION FLOATING COMIC SYMBOLS */}
            {emotion === 'confused' && (
              <text
                x="78"
                y="-45"
                fill="#FFD166"
                stroke={INK}
                strokeWidth="3"
                fontFamily="'Arial Black', sans-serif"
                fontWeight="900"
                fontSize="54"
              >
                ?
              </text>
            )}
            {emotion === 'angry' && (
              <g transform="translate(52, -52)">
                <path d="M-12,-4 L-2,-4 L-2,-14 M12,-4 L2,-4 L2,-14 M-12,4 L-2,4 L-2,14 M12,4 L2,4 L2,14" fill="none" stroke="#E63946" strokeWidth="4.5" strokeLinecap="round" />
              </g>
            )}
          </g>

          {/* Front (Right) Articulated Arm + Hand Props */}
          <g transform="translate(232, 224)">
            <g transform={`rotate(${rightShoulder})`}>
              <line x1="0" y1="0" x2="0" y2="62" stroke={INK} strokeWidth="13" strokeLinecap="round" />
              <g transform={`translate(0, 62) rotate(${rightElbow})`}>
                <line x1="0" y1="0" x2="0" y2="56" stroke={INK} strokeWidth="12" strokeLinecap="round" />
                <circle cx="0" cy="60" r="12" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />

                {/* Hand Props */}
                {(action === 'painting' || action === 'holding_roller') && (
                  <g transform="translate(0, 62)">
                    <line x1="0" y1="0" x2="22" y2="48" stroke="#6C757D" strokeWidth="6" />
                    <rect x="-8" y="44" width="64" height="22" rx="8" fill="#FFFFFF" stroke={INK} strokeWidth={STROKE} />
                  </g>
                )}
                {action === 'coffee' && (
                  <g transform="translate(-14, 52)">
                    <rect x="0" y="0" width="32" height="38" rx="6" fill="#FFD166" stroke={INK} strokeWidth="3.5" />
                  </g>
                )}
                {action === 'mic' && (
                  <g transform="translate(-8, 42)">
                    <rect x="0" y="12" width="14" height="38" rx="4" fill="#2B2D42" stroke={INK} strokeWidth="3" />
                    <circle cx="7" cy="6" r="14" fill="#E63946" stroke={INK} strokeWidth="3.5" />
                  </g>
                )}
                {(action === 'phone' || action === 'stealing') && (
                  <g transform="translate(-16, 46)">
                    <rect x="0" y="0" width="34" height="58" rx="7" fill="#1F2937" stroke={INK} strokeWidth="3.5" />
                    <rect x="4" y="6" width="26" height="42" rx="3" fill={action === 'phone' ? '#72EFDD' : '#334155'} />
                  </g>
                )}
                {action === 'signing' && (
                  <g transform="translate(-4, 50)">
                    <line x1="0" y1="0" x2="10" y2="44" stroke="#1D3557" strokeWidth="7" strokeLinecap="round" />
                    <line x1="0" y1="0" x2="10" y2="44" stroke={INK} strokeWidth="2" strokeLinecap="round" />
                  </g>
                )}
                {action === 'holding_rules' && (
                  <g transform="translate(-26, 36) rotate(-8)">
                    <rect x="0" y="0" width="54" height="68" rx="4" fill="#FFFBEA" stroke={INK} strokeWidth="3.5" />
                    <line x1="10" y1="16" x2="44" y2="16" stroke="#E63946" strokeWidth="5" strokeLinecap="round" />
                    <line x1="10" y1="30" x2="42" y2="30" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
                    <line x1="10" y1="42" x2="38" y2="42" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
                    <line x1="10" y1="54" x2="42" y2="54" stroke="#475569" strokeWidth="3.5" strokeLinecap="round" />
                  </g>
                )}
                {action === 'flashlight' && (
                  <g transform="translate(-8, 48)">
                    <polygon points="10,28 190,-55 190,115" fill="rgba(255, 243, 176, 0.34)" />
                    <rect x="-12" y="12" width="38" height="22" rx="5" fill="#334155" stroke={INK} strokeWidth="3.5" />
                    <rect x="22" y="8" width="14" height="30" rx="4" fill="#FFD166" stroke={INK} strokeWidth="3.5" />
                  </g>
                )}
                {action === 'stamping' && (
                  <g transform="translate(-16, 52)">
                    <rect x="4" y="0" width="24" height="22" rx="6" fill="#E63946" stroke={INK} strokeWidth="3.5" />
                    <rect x="-4" y="20" width="40" height="14" rx="3" fill="#2B2D42" stroke={INK} strokeWidth="3.5" />
                  </g>
                )}
              </g>
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
};
