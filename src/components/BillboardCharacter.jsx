import React, { useMemo } from 'react';
import * as THREE from 'three';
import { interpolate } from 'remotion';

const INK = '#080B12';

let cachedToonGradient = null;
function getToonGradientMap() {
  if (cachedToonGradient) return cachedToonGradient;
  const colors = new Uint8Array([84, 84, 84, 255, 174, 174, 174, 255, 255, 255, 255, 255]);
  const tex = new THREE.DataTexture(colors, 3, 1, THREE.RGBAFormat);
  tex.minFilter = THREE.NearestFilter;
  tex.magFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.needsUpdate = true;
  cachedToonGradient = tex;
  return tex;
}

const ToonPartBox = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  args = [1, 1, 1],
  color = '#F97316',
  emissive = '#000000',
  emissiveIntensity = 0,
  outline = 0.055,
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

const ToonPartCylinder = ({
  position = [0, 0, 0],
  rotation = [0, 0, 0],
  args = [0.2, 0.2, 1, 14],
  color = '#F97316',
  emissive = '#000000',
  emissiveIntensity = 0,
  outline = 0.045,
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
          <cylinderGeometry args={[args[0] + outline, args[1] + outline, args[2] + outline * 2, args[3] || 14]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      )}
    </group>
  );
};

const ToonPartSphere = ({
  position = [0, 0, 0],
  args = [0.5, 18, 16],
  color = '#FCD9B6',
  outline = 0.055,
}) => {
  const grad = useMemo(() => getToonGradientMap(), []);
  return (
    <group position={position}>
      <mesh castShadow receiveShadow>
        <sphereGeometry args={args} />
        <meshToonMaterial color={color} gradientMap={grad} />
      </mesh>
      {outline > 0 && (
        <mesh>
          <sphereGeometry args={[args[0] + outline, args[1] || 18, args[2] || 16]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
      )}
    </group>
  );
};

/**
 * High-expressivity 2D comic face plate rendered onto a crisp CanvasTexture and mounted on the 3D head.
 * Supports Bruno, Doppelganger (uncanny orange-hoodie double), Manager/Police, and Shadow Entity.
 */
function createFacePlateTexture(role = 'bruno', variant = null, emotion = 'neutral', mouthOpen = false) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, 512, 512);

  const isShadow = role === 'shadow' || role === 'double';
  const isDoppelganger = variant === 'doppelganger';
  const stroke = '#080B12';

  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (isShadow) {
    // Glowing crimson shadow entity eyes & eerie grin
    ctx.fillStyle = '#EF4444';
    ctx.shadowColor = '#EF4444';
    ctx.shadowBlur = 24;
    ctx.beginPath();
    ctx.ellipse(172, 232, 34, 24, 0.22, 0, Math.PI * 2);
    ctx.ellipse(340, 232, 34, 24, -0.22, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(176, 232, 10, 0, Math.PI * 2);
    ctx.arc(336, 232, 10, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.arc(256, 290, 96, Math.PI * 0.14, Math.PI * 0.86);
    ctx.stroke();
  } else if (isDoppelganger) {
    // Uncanny doppelganger: wide unsettling stare + pinpoint glinting pupils + frozen wide grin
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.ellipse(170, 224, 46, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(342, 224, 46, 52, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pinpoint eerie dark pupils with faint amber glint
    ctx.fillStyle = stroke;
    ctx.beginPath();
    ctx.arc(172, 228, 12, 0, Math.PI * 2);
    ctx.arc(340, 228, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FACC15';
    ctx.beginPath();
    ctx.arc(176, 223, 4, 0, Math.PI * 2);
    ctx.arc(344, 223, 4, 0, Math.PI * 2);
    ctx.fill();

    // Raised sinister eyebrows
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 18;
    ctx.beginPath();
    ctx.moveTo(118, 162); ctx.lineTo(212, 152);
    ctx.moveTo(394, 162); ctx.lineTo(300, 152);
    ctx.stroke();

    // Uncanny wide frozen grin showing teeth
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.arc(256, 300, 96, Math.PI * 0.08, Math.PI * 0.92);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Vertical tooth lines
    ctx.lineWidth = 7;
    for (const tx of [200, 228, 256, 284, 312]) {
      ctx.beginPath();
      ctx.moveTo(tx, 314);
      ctx.lineTo(tx, 384);
      ctx.stroke();
    }
  } else {
    const isWide = emotion === 'shocked' || emotion === 'paranoid';
    const isAngry = emotion === 'angry';
    const eyeRx = isWide ? 48 : 38;
    const eyeRy = isWide ? 58 : 44;
    const pupilR = isWide ? 13 : 18;

    // White sclera
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 15;
    ctx.beginPath();
    ctx.ellipse(172, 226, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(340, 226, eyeRx, eyeRy, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Pupils + specular highlight
    ctx.fillStyle = stroke;
    ctx.beginPath();
    ctx.arc(178, 230, pupilR, 0, Math.PI * 2);
    ctx.arc(346, 230, pupilR, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(186, 218, 7, 0, Math.PI * 2);
    ctx.arc(354, 218, 7, 0, Math.PI * 2);
    ctx.fill();

    // Eyebrows
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 18;
    if (isWide) {
      ctx.beginPath();
      ctx.moveTo(114, 152); ctx.lineTo(208, 122);
      ctx.moveTo(398, 152); ctx.lineTo(304, 122);
      ctx.stroke();
    } else if (isAngry) {
      ctx.beginPath();
      ctx.moveTo(118, 140); ctx.lineTo(212, 168);
      ctx.moveTo(394, 140); ctx.lineTo(300, 168);
      ctx.stroke();
    } else if (emotion === 'confused') {
      ctx.beginPath();
      ctx.moveTo(120, 156); ctx.lineTo(214, 144);
      ctx.moveTo(300, 162); ctx.lineTo(394, 134);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(122, 154); ctx.lineTo(212, 150);
      ctx.moveTo(300, 150); ctx.lineTo(390, 154);
      ctx.stroke();
    }

    // Mouth
    if (isWide) {
      ctx.fillStyle = '#7F1D1D';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 15;
      ctx.beginPath();
      ctx.ellipse(256, 344, 52, mouthOpen ? 58 : 42, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(218, 310, 76, 20);
    } else if (emotion === 'smirk') {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 17;
      ctx.beginPath();
      ctx.arc(256, 294, 74, Math.PI * 0.16, Math.PI * 0.74);
      ctx.stroke();
    } else if (mouthOpen) {
      ctx.fillStyle = '#7F1D1D';
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.roundRect(208, 322, 96, 52, 24);
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 16;
      ctx.beginPath();
      ctx.moveTo(206, 344);
      ctx.quadraticCurveTo(256, 362, 306, 340);
      ctx.stroke();
    }

    // Sweat drop on shock/paranoia
    if (isWide) {
      ctx.fillStyle = '#38BDF8';
      ctx.strokeStyle = '#0369A1';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(426, 126);
      ctx.quadraticCurveTo(464, 192, 426, 222);
      ctx.quadraticCurveTo(388, 192, 426, 126);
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
 * Hand-held 3D/Toon Props attached to the character's right hand pivot:
 * - 'flashlight': Toon flashlight + sweeping volumetric yellow light cone + warm PointLight
 * - 'key': Gleaming golden 3D key raised visibly toward camera
 * - 'phone': Glowing smartphone illuminating the character's face
 */
const HandHeldProp3D = ({ propType = null, localFrame = 0 }) => {
  const grad = useMemo(() => getToonGradientMap(), []);
  if (!propType) return null;

  if (propType === 'flashlight') {
    const beamPulse = 0.28 + Math.sin(localFrame * 0.35) * 0.04;
    return (
      <group position={[0, -0.05, 0.25]} rotation={[Math.PI / 2, 0, 0]}>
        {/* Flashlight Handle */}
        <ToonPartCylinder position={[0, 0.1, 0]} args={[0.13, 0.11, 0.62, 12]} color="#1E293B" outline={0.035} />
        {/* Flashlight Head */}
        <ToonPartCylinder position={[0, 0.48, 0]} args={[0.21, 0.14, 0.22, 14]} color="#475569" outline={0.035} />
        {/* Glowing Lens */}
        <mesh position={[0, 0.6, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.04, 14]} />
          <meshBasicMaterial color="#FEF08A" />
        </mesh>
        {/* Outer Volumetric Light Cone */}
        <mesh position={[0, 3.55, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[1.85, 5.9, 24, 1, true]} />
          <meshBasicMaterial
            color="#FEF08A"
            transparent
            opacity={beamPulse}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Inner Bright Volumetric Core Cone */}
        <mesh position={[0, 2.35, 0]} rotation={[Math.PI, 0, 0]}>
          <coneGeometry args={[0.85, 3.5, 18, 1, true]} />
          <meshBasicMaterial
            color="#FEF9C3"
            transparent
            opacity={beamPulse + 0.16}
            depthWrite={false}
            side={THREE.DoubleSide}
          />
        </mesh>
        {/* Warm Sweeping Point Light */}
        <pointLight position={[0, 1.4, 0]} color="#FEF08A" intensity={3.2} distance={10} />
      </group>
    );
  }

  if (propType === 'key') {
    const sparkle = 0.85 + Math.sin(localFrame * 0.4) * 0.2;
    return (
      <group position={[0, -0.05, 0.32]} rotation={[0.15, Math.sin(localFrame * 0.16) * 0.25, 0.12]} scale={[1.25, 1.25, 1.25]}>
        {/* Key Bow (Golden Ring) */}
        <mesh position={[0, 0.12, 0]} castShadow>
          <torusGeometry args={[0.24, 0.065, 12, 22]} />
          <meshToonMaterial color="#FACC15" gradientMap={grad} emissive="#EAB308" emissiveIntensity={0.85} />
        </mesh>
        <mesh position={[0, 0.12, 0]}>
          <torusGeometry args={[0.24, 0.095, 12, 22]} />
          <meshBasicMaterial color={INK} side={THREE.BackSide} />
        </mesh>
        {/* Key Shaft */}
        <ToonPartCylinder position={[0, 0.68, 0]} args={[0.06, 0.06, 0.72, 10]} color="#FACC15" emissive="#EAB308" emissiveIntensity={0.85} outline={0.03} />
        {/* Key Teeth */}
        <ToonPartBox position={[0.14, 0.82, 0]} args={[0.22, 0.1, 0.08]} color="#FDE047" emissive="#EAB308" emissiveIntensity={0.9} outline={0.025} />
        <ToonPartBox position={[0.12, 0.98, 0]} args={[0.18, 0.1, 0.08]} color="#FDE047" emissive="#EAB308" emissiveIntensity={0.9} outline={0.025} />
        {/* Golden Glint Point Light */}
        <pointLight position={[0, 0.6, 0.4]} color="#FACC15" intensity={2.4 * sparkle} distance={5} />
      </group>
    );
  }

  if (propType === 'phone') {
    return (
      <group position={[0, -0.05, 0.18]} rotation={[0.35, -0.35, 0.1]}>
        {/* Phone Body */}
        <ToonPartBox position={[0, 0, 0]} args={[0.34, 0.62, 0.08]} color="#0F172A" outline={0.03} />
        {/* Glowing Screen */}
        <mesh position={[0, 0, 0.048]}>
          <planeGeometry args={[0.27, 0.52]} />
          <meshBasicMaterial color="#38BDF8" />
        </mesh>
        {/* Cyan Screen Glow illuminating Bruno's face */}
        <pointLight position={[0, 0.05, 0.35]} color="#38BDF8" intensity={3.0} distance={4.5} />
      </group>
    );
  }

  return null;
};

/**
 * Articulated 3D Toon + Expressive 2D Face Character Rig for Bruno vs. Reglas de Supervivencia.
 * Independent groups for head, torso, leftArm, rightArm, leftLeg, rightLeg so walk/run
 * animations swing limbs cleanly in opposite phase with vertical bounce (ZERO sliding statues).
 */
export const BillboardCharacter = ({
  role = 'bruno',
  variant = null,
  position = [0, 0, 0],
  scale = 1.0,
  emotion = 'neutral',
  action = 'idle',
  handProp = null,
  flip = false,
  localFrame = 0,
}) => {
  const isShadow = role === 'shadow' || role === 'double';
  const isManager = role === 'manager' || role === 'police';
  const isDoppelganger = variant === 'doppelganger';

  const skin = isShadow ? '#111827' : isDoppelganger ? '#E6D7C3' : '#FCD9B6';
  const hoodie = isShadow ? '#1E1B4B' : isManager ? '#334155' : '#F97316';
  const hoodieAccent = isShadow ? '#0F172A' : isManager ? '#1E293B' : '#EA580C';
  const pants = isShadow ? '#05070B' : '#1E293B';
  const shoeColor = isShadow ? '#0F172A' : '#F8FAFC';
  const hairColor = isShadow ? '#020617' : isManager ? '#64748B' : '#27170E';

  const effectiveProp =
    handProp ||
    (action === 'flashlight' ? 'flashlight' : action === 'phone' ? 'phone' : action === 'key' ? 'key' : null);

  const mouthOpen = (Math.floor(localFrame / 5) % 2) === 0;
  const faceTex = useMemo(
    () => createFacePlateTexture(role, variant, emotion, mouthOpen),
    [role, variant, emotion, mouthOpen]
  );

  // ==================== ARTICULATED LOCOMOTION & ACTION KINEMATICS ====================
  const isWalk = action === 'walk' || action === 'walking';
  const isRun = action === 'run' || action === 'running';
  const isPanic = action === 'panicking' || action === 'blocking';
  const isHiding = action === 'hiding';
  const isPointing = action === 'pointing';
  const isHoldingRules = action === 'holding_rules';

  const strideFreq = isRun ? 0.5 : 0.35;
  const swing = isWalk || isRun ? Math.sin(localFrame * strideFreq) : 0;

  // Vertical bounce: exact Math.abs(Math.sin(frame * 0.35)) * 0.08+ stride bob
  const bounceY = isWalk || isRun
    ? Math.abs(Math.sin(localFrame * strideFreq)) * (isRun ? 0.14 : 0.095)
    : isPanic
      ? Math.abs(Math.sin(localFrame * 0.55)) * 0.14
      : isHiding
        ? -0.45
        : Math.sin(localFrame * 0.1) * 0.03;

  // Forward travel during walk/run so characters genuinely stride through hallways!
  const strideTravelZ = isWalk
    ? interpolate(localFrame, [0, 90], [-1.9, 1.1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
    : isRun
      ? interpolate(localFrame, [0, 90], [-2.8, 1.8], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' })
      : 0;

  // Legs (opposite-phase swing)
  const leftLegRotX = isWalk || isRun
    ? swing * (isRun ? 0.85 : 0.65)
    : isHiding
      ? -0.55
      : 0;
  const rightLegRotX = isWalk || isRun
    ? -swing * (isRun ? 0.85 : 0.65)
    : isHiding
      ? -0.55
      : 0;

  // Left arm (opposite to left leg)
  const leftArmRotX = isPanic
    ? -2.35 + Math.sin(localFrame * 0.8) * 0.15
    : isHoldingRules
      ? -0.85
      : isWalk || isRun
        ? -swing * (isRun ? 0.78 : 0.58)
        : Math.sin(localFrame * 0.08) * 0.06;
  const leftArmRotZ = isPanic ? -0.35 : 0.14;

  // Right arm (synchronized with hand props!)
  let rightArmRotX = isWalk || isRun
    ? swing * (isRun ? 0.78 : 0.58)
    : -Math.sin(localFrame * 0.08) * 0.06;
  let rightArmRotY = 0;
  let rightArmRotZ = -0.14;

  if (effectiveProp === 'flashlight') {
    // Sweeping flashlight beam across the dark room
    rightArmRotX = -1.42 + Math.sin(localFrame * 0.18) * 0.1;
    rightArmRotY = Math.sin(localFrame * 0.14) * 0.45;
    rightArmRotZ = -0.08;
  } else if (effectiveProp === 'key') {
    // Raised golden key held prominently forward
    rightArmRotX = -1.62 + Math.sin(localFrame * 0.16) * 0.08;
    rightArmRotY = -0.15;
    rightArmRotZ = -0.22;
  } else if (effectiveProp === 'phone') {
    // Phone held up illuminating face
    rightArmRotX = -1.78 + Math.sin(localFrame * 0.15) * 0.05;
    rightArmRotY = -0.42;
    rightArmRotZ = 0.25;
  } else if (isPanic) {
    rightArmRotX = -2.35 + Math.cos(localFrame * 0.8) * 0.15;
    rightArmRotZ = 0.35;
  } else if (isPointing) {
    rightArmRotX = -1.35;
    rightArmRotZ = -0.12;
  } else if (isHoldingRules) {
    rightArmRotX = -0.85;
  }

  // Torso subtle lean & twist + head expression
  const torsoTwistY = isWalk || isRun ? swing * 0.1 : 0;
  const torsoTiltX = isRun ? 0.14 : isWalk ? 0.06 : isHiding ? 0.25 : 0;
  const headBobZ = isPanic
    ? Math.sin(localFrame * 0.7) * 0.08
    : isWalk || isRun
      ? swing * 0.04
      : Math.sin(localFrame * 0.09) * 0.03;
  const facingY = flip ? -0.25 : 0;

  return (
    <group
      position={[position[0], position[1], position[2] + strideTravelZ]}
      rotation={[0, facingY, 0]}
      scale={[scale, scale, scale]}
    >
      {/* Grounded Contact Shadow Disc */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
        <circleGeometry args={[1.05, 24]} />
        <meshBasicMaterial color="#020617" transparent opacity={0.48} />
      </mesh>

      {/* Articulated Body Root with Stride Vertical Bounce */}
      <group position={[0, bounceY, 0]}>
        {/* ==================== LEFT LEG GROUP (Hip Pivot) ==================== */}
        <group position={[-0.34, 1.62, 0]} rotation={[leftLegRotX, 0, 0]}>
          <ToonPartBox position={[0, -0.72, 0]} args={[0.42, 1.42, 0.42]} color={pants} outline={0.05} />
          {/* Sneaker */}
          <ToonPartBox position={[0, -1.48, 0.12]} args={[0.46, 0.26, 0.66]} color={shoeColor} outline={0.045} />
        </group>

        {/* ==================== RIGHT LEG GROUP (Hip Pivot) ==================== */}
        <group position={[0.34, 1.62, 0]} rotation={[rightLegRotX, 0, 0]}>
          <ToonPartBox position={[0, -0.72, 0]} args={[0.42, 1.42, 0.42]} color={pants} outline={0.05} />
          {/* Sneaker */}
          <ToonPartBox position={[0, -1.48, 0.12]} args={[0.46, 0.26, 0.66]} color={shoeColor} outline={0.045} />
        </group>

        {/* ==================== TORSO GROUP ==================== */}
        <group position={[0, 2.38, 0]} rotation={[torsoTiltX, torsoTwistY, 0]}>
          {/* Main Hoodie / Uniform Torso */}
          <ToonPartBox position={[0, 0, 0]} args={[1.28, 1.52, 0.72]} color={hoodie} outline={0.06} />

          {/* Hoodie Front Pocket & Drawstrings (or Manager Badge) */}
          {!isManager && !isShadow ? (
            <>
              <ToonPartBox position={[0, -0.42, 0.38]} args={[0.76, 0.38, 0.08]} color={hoodieAccent} outline={0.03} />
              <ToonPartBox position={[-0.2, 0.34, 0.38]} args={[0.06, 0.48, 0.06]} color="#FEF3C7" outline={0.02} />
              <ToonPartBox position={[0.2, 0.34, 0.38]} args={[0.06, 0.48, 0.06]} color="#FEF3C7" outline={0.02} />
            </>
          ) : isManager ? (
            <ToonPartBox position={[0.32, 0.26, 0.39]} args={[0.26, 0.18, 0.06]} color="#FACC15" outline={0.025} />
          ) : null}

          {/* Rules Sheet Prop when holding_rules */}
          {isHoldingRules && (
            <ToonPartBox position={[0, -0.1, 0.82]} rotation={[-0.25, 0, 0]} args={[0.72, 0.85, 0.05]} color="#FEF3C7" outline={0.03} />
          )}

          {/* ==================== LEFT ARM GROUP (Shoulder Pivot) ==================== */}
          <group position={[-0.84, 0.56, 0]} rotation={[leftArmRotX, 0, leftArmRotZ]}>
            <ToonPartBox position={[0, -0.58, 0]} args={[0.36, 1.18, 0.36]} color={hoodie} outline={0.05} />
            <ToonPartSphere position={[0, -1.24, 0]} args={[0.2, 14, 12]} color={skin} outline={0.04} />
          </group>

          {/* ==================== RIGHT ARM GROUP (Shoulder Pivot + Hand Props) ==================== */}
          <group position={[0.84, 0.56, 0]} rotation={[rightArmRotX, rightArmRotY, rightArmRotZ]}>
            <ToonPartBox position={[0, -0.58, 0]} args={[0.36, 1.18, 0.36]} color={hoodie} outline={0.05} />
            <group position={[0, -1.24, 0]}>
              <ToonPartSphere position={[0, 0, 0]} args={[0.2, 14, 12]} color={skin} outline={0.04} />
              {/* Synchronized 3D/Toon Hand-Held Prop */}
              <HandHeldProp3D propType={effectiveProp} localFrame={localFrame} />
            </group>
          </group>

          {/* ==================== HEAD GROUP (Neck Pivot) ==================== */}
          <group position={[0, 1.44, 0]} rotation={[0, 0, headBobZ]}>
            {/* Stylized Rounded Toon Head */}
            <ToonPartSphere position={[0, 0, 0]} args={[0.64, 22, 18]} color={skin} outline={0.06} />

            {/* Stylized Cel-Shaded Spiky Hair Cap */}
            <ToonPartBox position={[0, 0.44, -0.06]} args={[1.18, 0.42, 1.18]} color={hairColor} outline={0.05} />
            <ToonPartBox position={[-0.36, 0.66, 0.14]} rotation={[0, 0, 0.28]} args={[0.36, 0.32, 0.48]} color={hairColor} outline={0.045} />
            <ToonPartBox position={[0.04, 0.72, 0.16]} rotation={[0, 0, -0.1]} args={[0.42, 0.36, 0.52]} color={hairColor} outline={0.045} />
            <ToonPartBox position={[0.38, 0.64, 0.12]} rotation={[0, 0, -0.3]} args={[0.34, 0.28, 0.46]} color={hairColor} outline={0.045} />

            {/* High-Expressivity 2D Comic Face Plate mounted cleanly in front of head */}
            <mesh position={[0, -0.02, 0.66]}>
              <planeGeometry args={[1.12, 1.12]} />
              <meshBasicMaterial map={faceTex} transparent alphaTest={0.06} side={THREE.DoubleSide} />
            </mesh>
          </group>
        </group>
      </group>
    </group>
  );
};
