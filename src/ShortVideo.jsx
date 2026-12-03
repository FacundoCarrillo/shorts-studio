import React from 'react';
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from 'remotion';
import timeline from './data/timeline.json';
import { Stage25D } from './components/Stage25D';
import { Character25D } from './components/Character25D';
import { MoneyStageProps, MoneyHud } from './components/MoneyProps';
import { OneWordSubtitles } from './components/OneWordSubtitles';
import { ChoiceOverlay } from './components/ChoiceOverlay';
import { SimulationHUD } from './components/SimulationHUD';

const FONT = "'Montserrat', 'Segoe UI Black', 'Arial Black', Impact, sans-serif";
const INK = '#0D0F14';

function buildCountdownMap(scenes) {
  const map = {};
  let i = 0;
  while (i < scenes.length) {
    const hud = scenes[i].hud || {};
    if (typeof hud.countdownFrom === 'number') {
      const startVal = hud.countdownFrom;
      const run = [i];
      let j = i + 1;
      while (j < scenes.length && scenes[j].hud && scenes[j].hud.countdown === true) {
        run.push(j);
        j++;
      }
      const hasFreezeAfter = j < scenes.length && scenes[j].hud && scenes[j].hud.freeze === true;
      const endTarget = hasFreezeAfter ? 2 : 0;
      const totalRunFrames = run.reduce((acc, idx) => acc + Math.max(1, scenes[idx].endFrame - scenes[idx].startFrame), 0);

      let elapsed = 0;
      for (const idx of run) {
        const dur = Math.max(1, scenes[idx].endFrame - scenes[idx].startFrame);
        const from = startVal - (startVal - endTarget) * (elapsed / totalRunFrames);
        elapsed += dur;
        const to = startVal - (startVal - endTarget) * (elapsed / totalRunFrames);
        map[scenes[idx].id] = { from, to, frozen: false };
      }
      if (hasFreezeAfter) {
        map[scenes[j].id] = { from: endTarget, to: endTarget, frozen: true };
        i = j + 1;
      } else {
        i = j;
      }
    } else {
      i++;
    }
  }
  return map;
}

const SurvivalHud = ({ hud = {}, localFrame = 0, hidden = false }) => {
  const { fps } = useVideoConfig();
  if (hidden) return null;
  const enter = spring({ fps, frame: localFrame, config: { damping: 14, stiffness: 200 } });

  return (
    <div style={{ position: 'absolute', top: 76, left: 40, right: 168, zIndex: 45, pointerEvents: 'none' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        {/* Episode Badge */}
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

        {/* Night Shift Clock */}
        {hud.clock && (
          <div
            style={{
              background: '#050811',
              border: `5px solid ${hud.clockAlert ? '#EF4444' : '#334155'}`,
              borderRadius: 18,
              padding: '6px 20px',
              fontFamily: "'Consolas', 'Courier New', monospace",
              fontWeight: 900,
              fontSize: 48,
              color: hud.clockAlert ? '#EF4444' : '#38BDF8',
              boxShadow: hud.clockAlert ? '0 0 26px rgba(239,68,68,0.65)' : '0 7px 0 rgba(0,0,0,0.35)',
            }}
          >
            {hud.clock}
          </div>
        )}
      </div>

      {/* Survival Rule Callout Card */}
      {hud.ruleNumber && hud.ruleText && (
        <div
          style={{
            marginTop: 18,
            maxWidth: 720,
            transform: `scale(${interpolate(enter, [0, 1], [0.8, 1])}) rotate(-1deg)`,
            transformOrigin: 'left top',
            background: '#FEF3C7',
            border: `6px solid ${INK}`,
            borderRadius: 20,
            padding: '14px 24px',
            boxShadow: '0 10px 0 rgba(0,0,0,0.38)',
          }}
        >
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 30, color: '#DC2626', letterSpacing: 1 }}>
            REGLA #{hud.ruleNumber}
          </div>
          <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 36, lineHeight: 1.12, color: INK, marginTop: 4 }}>
            {hud.ruleText.toUpperCase()}
          </div>
        </div>
      )}
    </div>
  );
};

const MicroScene = ({
  scene,
  sceneIndex,
  durationInFrames,
  deal,
  countdownState,
  choiceStartFrame,
  isSimulation,
  simulationMilestones,
  prevProgress,
}) => {
  const rawLocalFrame = useCurrentFrame();
  const globalFrame = scene.startFrame + rawLocalFrame;

  // Freeze scene motion & character animation during the final 6-second ChoiceOverlay!
  const isFrozen = choiceStartFrame !== null && globalFrame >= choiceStartFrame;
  const frozenLocalFrame = isFrozen
    ? Math.max(0, choiceStartFrame - scene.startFrame)
    : rawLocalFrame;

  const leadActor = scene.actors && scene.actors.length > 0 ? scene.actors[0] : null;
  const focusX = leadActor ? leadActor.x : 540;
  const focusY = leadActor ? leadActor.y - 260 : 980;
  const sceneProps = scene.props || [];

  return (
    <AbsoluteFill>
      <Stage25D
        env={scene.env}
        camera={scene.camera}
        prop={scene.prop}
        localFrame={frozenLocalFrame}
        durationInFrames={durationInFrames}
        focusX={focusX}
        focusY={focusY}
        renderBackProps={({ parallaxX }) => (
          <MoneyStageProps
            props={sceneProps}
            env={scene.env}
            parallaxX={parallaxX}
            localFrame={frozenLocalFrame}
            layer="back"
          />
        )}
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
              frozenFrame={isFrozen ? frozenLocalFrame : null}
            />
          ))
        }
        renderFrontProps={({ parallaxX }) => (
          <MoneyStageProps
            props={sceneProps}
            env={scene.env}
            parallaxX={parallaxX}
            localFrame={frozenLocalFrame}
            layer="front"
          />
        )}
      />

      {isSimulation ? (
        <SimulationHUD
          milestones={simulationMilestones}
          hud={scene.hud || {}}
          localFrame={frozenLocalFrame}
          durationInFrames={durationInFrames}
          prevProgress={prevProgress}
        />
      ) : deal ? (
        <MoneyHud
          deal={deal}
          hud={scene.hud || {}}
          props={sceneProps}
          localFrame={frozenLocalFrame}
          durationInFrames={durationInFrames}
          sceneIndex={sceneIndex}
          countdownState={countdownState}
        />
      ) : (
        <SurvivalHud hud={scene.hud || {}} localFrame={frozenLocalFrame} hidden={isFrozen} />
      )}
    </AbsoluteFill>
  );
};

export const ShortVideo = () => {
  const scenes = timeline.scenes || [];
  const countdownMap = buildCountdownMap(scenes);
  const choiceStartFrame =
    timeline.choice && typeof timeline.choice.startFrame === 'number'
      ? timeline.choice.startFrame
      : null;

  const freezeSceneIdx =
    choiceStartFrame !== null
      ? scenes.findIndex((s) => choiceStartFrame >= s.startFrame && choiceStartFrame < s.endFrame)
      : -1;

  if (timeline.visualTheme === 'roblox' || timeline.channel === 'qps') {
    throw new Error('PROHIBIDO renderizar ShortVideo (Character25D/Stage25D) en canal QPS / tema Roblox. Debe montarse RobloxVideo en Root.jsx.');
  }

  const isSimulation = Boolean(timeline.simulation);
  const simulationMilestones = (timeline.simulation && timeline.simulation.milestones) || [];

  return (
    <AbsoluteFill style={{ backgroundColor: '#0E131F' }}>
      {scenes.map((scene, sceneIndex) => {
        if (freezeSceneIdx !== -1 && sceneIndex > freezeSceneIdx) return null;
        const dur =
          freezeSceneIdx !== -1 && sceneIndex === freezeSceneIdx
            ? Math.max(1, timeline.totalFrames - scene.startFrame)
            : Math.max(1, scene.endFrame - scene.startFrame);
        const prevScene = sceneIndex > 0 ? scenes[sceneIndex - 1] : null;
        const prevProgress =
          prevScene && prevScene.hud && typeof prevScene.hud.progress === 'number'
            ? prevScene.hud.progress
            : 0;
        return (
          <Sequence key={scene.id} from={scene.startFrame} durationInFrames={dur}>
            <MicroScene
              scene={scene}
              sceneIndex={sceneIndex}
              durationInFrames={Math.max(1, scene.endFrame - scene.startFrame)}
              deal={timeline.deal}
              countdownState={countdownMap[scene.id] || null}
              choiceStartFrame={choiceStartFrame}
              isSimulation={isSimulation}
              simulationMilestones={simulationMilestones}
              prevProgress={prevProgress}
            />
          </Sequence>
        );
      })}

      {/* Subtle lower-third contrast gradient so white subtitles always pop */}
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
      <Audio src={staticFile('audio/master-mix.wav')} />
    </AbsoluteFill>
  );
};
