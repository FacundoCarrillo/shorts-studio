import { useLayoutEffect } from 'react';
import { Easing, interpolate } from 'remotion';
import { useThree } from '@react-three/fiber';

const CUBIC_EASE = Easing.inOut(Easing.cubic);
const FAST_ZOOM_EASE = Easing.out(Easing.cubic);

/**
 * Resolves cinematic 3D drone start/end camera & lookAt trajectories for the 5 official presets:
 * - 'pull-back': tight close-up on key detail -> fast dramatic reveal pulling back to full scene
 * - 'fly-through': forward drone flight gliding down hallways, streets, tracks, or runways
 * - 'orbit-dron': sweeping orbital arc around the characters/action
 * - 'aerial-reveal': diagonal upward crane/drone lift revealing the entire 3D world from above
 * - 'crash-zoom': rapid high-tension zoom straight toward the subject's face on twists/punchlines
 */
export function resolveDronePreset(preset = 'orbit-dron', focusPos = [0, 3.0, 0], distScale = 1.0) {
  const [fx, fy, fz] = focusPos;
  const s = distScale;

  switch (preset) {
    case 'pull-back':
      return {
        mode: 'linear',
        cameraStart: [fx + 0.35 * s, fy + 0.95, fz + 6.4 * s],
        cameraEnd: [fx - 1.6 * s, fy + 2.35, fz + 15.6 * s],
        lookAtStart: [fx, fy + 0.85, fz],
        lookAtEnd: [fx, fy + 0.25, fz - 1.5],
        ease: CUBIC_EASE,
        rollAmp: 0.014,
      };
    case 'fly-through':
      return {
        mode: 'linear',
        cameraStart: [fx - 1.45 * s, fy + 2.05, fz + 18.2 * s],
        cameraEnd: [fx + 0.75 * s, fy + 1.15, fz + 8.0 * s],
        lookAtStart: [fx, fy + 0.55, fz - 3.5],
        lookAtEnd: [fx, fy + 0.45, fz - 0.6],
        ease: CUBIC_EASE,
        rollAmp: 0.02,
      };
    case 'hallway-picado':
      return {
        mode: 'linear',
        cameraStart: [fx - 2.3 * s, 4.65, fz + 14.5 * s],
        cameraEnd: [fx + 1.55 * s, 4.35, fz + 7.4 * s],
        lookAtStart: [fx, fy + 0.25, fz - 1.2],
        lookAtEnd: [fx, fy + 0.35, fz + 0.4],
        ease: CUBIC_EASE,
        rollAmp: 0.018,
      };
    case 'choice-eye-zoom':
      return {
        mode: 'linear',
        cameraStart: [fx + 0.15 * s, fy + 1.38, fz + 8.8 * s],
        cameraEnd: [fx, fy + 1.36, fz + 5.1 * s],
        lookAtStart: [fx, fy + 1.32, fz],
        lookAtEnd: [fx, fy + 1.35, fz],
        ease: CUBIC_EASE,
        rollAmp: 0.008,
      };
    case 'aerial-reveal':
      return {
        mode: 'linear',
        cameraStart: [fx - 2.6 * s, fy + 1.2, fz + 11.4 * s],
        cameraEnd: [fx + 4.8 * s, fy + 7.0, fz + 16.0 * s],
        lookAtStart: [fx, fy + 0.4, fz],
        lookAtEnd: [fx, fy - 0.1, fz - 2.2],
        ease: CUBIC_EASE,
        rollAmp: 0.016,
      };
    case 'crash-zoom':
    case 'dramatic-zoom':
    case 'crash-zoom-in':
      return {
        mode: 'linear',
        cameraStart: [fx + 0.95 * s, fy + 1.45, fz + 13.4 * s],
        cameraEnd: [fx + 0.1 * s, fy + 1.05, fz + 6.4 * s],
        lookAtStart: [fx, fy + 0.65, fz],
        lookAtEnd: [fx, fy + 1.02, fz],
        ease: FAST_ZOOM_EASE,
        rollAmp: 0.025,
      };
    case 'orbit-dron':
    case 'orbit-left':
    case 'orbit-right':
    case 'pan-left':
    case 'pan-right':
    case 'wide':
    default: {
      const reverse = preset === 'orbit-right' || preset === 'pan-right';
      return {
        mode: 'orbit',
        angleStart: reverse ? 0.44 : -0.44,
        angleEnd: reverse ? -0.42 : 0.42,
        radiusStart: 13.8 * s,
        radiusEnd: 11.6 * s,
        heightStart: fy + 1.95,
        heightEnd: fy + 2.45,
        lookAtStart: [fx, fy + 0.4, fz - 0.3],
        lookAtEnd: [fx, fy + 0.45, fz - 0.7],
        ease: CUBIC_EASE,
        rollAmp: 0.014,
      };
    }
  }
}

/**
 * Universal Deterministic 3D Drone Camera Controller for BrunoToon3D, RobloxVideo, and SabiasQue3D.
 * Uses Remotion frame interpolation (Easing.inOut(Easing.cubic)) + organic drone hover + optional impact shake.
 */
export const DroneCameraRig = ({
  preset = 'orbit-dron',
  cameraStart = null,
  cameraEnd = null,
  lookAtStart = null,
  lookAtEnd = null,
  focusPos = [0, 3.0, 0],
  distScale = 1.0,
  localFrame = 0,
  globalFrame = null,
  durationInFrames = 60,
  shakeIntensity = 0,
  floatAmplitude = 0.08,
}) => {
  const { camera } = useThree();
  const frameForWave = globalFrame !== null ? globalFrame : localFrame;

  const rawT = Math.min(1, Math.max(0, localFrame / Math.max(1, durationInFrames - 1)));
  const resolved = resolveDronePreset(preset, focusPos, distScale);
  const easedT = (resolved.ease || CUBIC_EASE)(rawT);

  let camX = 0;
  let camY = 4.5;
  let camZ = 12.0;
  let lx = focusPos[0];
  let ly = focusPos[1];
  let lz = focusPos[2];

  if (cameraStart && cameraEnd) {
    const t = CUBIC_EASE(rawT);
    camX = interpolate(t, [0, 1], [cameraStart[0], cameraEnd[0]]);
    camY = interpolate(t, [0, 1], [cameraStart[1], cameraEnd[1]]);
    camZ = interpolate(t, [0, 1], [cameraStart[2], cameraEnd[2]]);
    const l0 = lookAtStart || focusPos;
    const l1 = lookAtEnd || focusPos;
    lx = interpolate(t, [0, 1], [l0[0], l1[0]]);
    ly = interpolate(t, [0, 1], [l0[1], l1[1]]);
    lz = interpolate(t, [0, 1], [l0[2], l1[2]]);
  } else if (resolved.mode === 'orbit') {
    const angle = interpolate(easedT, [0, 1], [resolved.angleStart, resolved.angleEnd]);
    const radius = interpolate(easedT, [0, 1], [resolved.radiusStart, resolved.radiusEnd]);
    camX = focusPos[0] + Math.sin(angle) * radius;
    camZ = focusPos[2] + Math.cos(angle) * radius;
    camY = interpolate(easedT, [0, 1], [resolved.heightStart, resolved.heightEnd]);
    lx = interpolate(easedT, [0, 1], [resolved.lookAtStart[0], resolved.lookAtEnd[0]]);
    ly = interpolate(easedT, [0, 1], [resolved.lookAtStart[1], resolved.lookAtEnd[1]]);
    lz = interpolate(easedT, [0, 1], [resolved.lookAtStart[2], resolved.lookAtEnd[2]]);
  } else {
    camX = interpolate(easedT, [0, 1], [resolved.cameraStart[0], resolved.cameraEnd[0]]);
    camY = interpolate(easedT, [0, 1], [resolved.cameraStart[1], resolved.cameraEnd[1]]);
    camZ = interpolate(easedT, [0, 1], [resolved.cameraStart[2], resolved.cameraEnd[2]]);
    lx = interpolate(easedT, [0, 1], [resolved.lookAtStart[0], resolved.lookAtEnd[0]]);
    ly = interpolate(easedT, [0, 1], [resolved.lookAtStart[1], resolved.lookAtEnd[1]]);
    lz = interpolate(easedT, [0, 1], [resolved.lookAtStart[2], resolved.lookAtEnd[2]]);
  }

  // Organic drone hover (gentle floating bob + subtle banking roll)
  const droneFloatY = Math.sin(frameForWave * 0.05) * floatAmplitude;
  const droneFloatX = Math.cos(frameForWave * 0.037) * (floatAmplitude * 0.65);
  const droneRoll = Math.sin(frameForWave * 0.042) * (resolved.rollAmp || 0.012);

  // Impact / danger camera shake
  const effectiveShake = preset === 'camera-shake' ? Math.max(shakeIntensity, 0.36) : shakeIntensity;
  const sx = effectiveShake > 0
    ? (Math.sin(localFrame * 2.1) * 0.72 + Math.cos(localFrame * 3.4) * 0.28) * effectiveShake
    : 0;
  const sy = effectiveShake > 0
    ? (Math.cos(localFrame * 2.5) * 0.65 + Math.sin(localFrame * 3.9) * 0.35) * effectiveShake
    : 0;
  const shakeRoll = effectiveShake > 0 ? Math.sin(localFrame * 1.9) * 0.05 * Math.min(1.5, effectiveShake) : 0;

  useLayoutEffect(() => {
    camera.position.set(camX + droneFloatX + sx, camY + droneFloatY + sy, camZ);
    camera.lookAt(lx + sx * 0.25, ly + sy * 0.2, lz);
    camera.rotation.z += droneRoll + shakeRoll;
    camera.updateProjectionMatrix();
  }, [camera, camX, camY, camZ, lx, ly, lz, droneFloatX, droneFloatY, droneRoll, sx, sy, shakeRoll]);

  return null;
};
