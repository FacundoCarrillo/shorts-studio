import React from 'react';
import { AbsoluteFill, Audio, Sequence, staticFile, useCurrentFrame } from 'remotion';
import timeline from './data/timeline.json';
import { Stage25D } from './components/Stage25D';
import { Character25D } from './components/Character25D';
import { OneWordSubtitles } from './components/OneWordSubtitles';

const MicroScene = ({ scene, durationInFrames }) => {
  const localFrame = useCurrentFrame();
  const leadActor = scene.actors && scene.actors.length > 0 ? scene.actors[0] : null;
  const focusX = leadActor ? leadActor.x : 540;
  const focusY = leadActor ? leadActor.y - 260 : 980;

  return (
    <Stage25D
      env={scene.env}
      camera={scene.camera}
      prop={scene.prop}
      localFrame={localFrame}
      durationInFrames={durationInFrames}
      focusX={focusX}
      focusY={focusY}
      renderActors={() =>
        (scene.actors || []).map((actor, idx) => (
          <Character25D
            key={`${scene.id}-actor-${idx}`}
            actorIndex={idx}
            role={actor.role}
            x={actor.x}
            y={actor.y || 1230}
            scale={actor.scale || 1}
            emotion={actor.emotion || 'neutral'}
            action={actor.action || 'idle'}
            flip={Boolean(actor.flip)}
          />
        ))
      }
    />
  );
};

export const ShortVideo = () => {
  const scenes = timeline.scenes || [];

  return (
    <AbsoluteFill style={{ backgroundColor: '#0E131F' }}>
      {scenes.map((scene) => {
        const dur = Math.max(1, scene.endFrame - scene.startFrame);
        return (
          <Sequence key={scene.id} from={scene.startFrame} durationInFrames={dur}>
            <MicroScene scene={scene} durationInFrames={dur} />
          </Sequence>
        );
      })}

      {/* Subtle lower-third contrast gradient so white 1-word subtitles always pop */}
      <div
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          height: 460,
          background: 'linear-gradient(0deg, rgba(8,11,18,0.46) 0%, rgba(8,11,18,0) 100%)',
          pointerEvents: 'none',
          zIndex: 60,
        }}
      />

      <OneWordSubtitles />
      <Audio src={staticFile('audio/master-mix.wav')} />
    </AbsoluteFill>
  );
};
