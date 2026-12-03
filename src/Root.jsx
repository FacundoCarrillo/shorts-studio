import React from 'react';
import { Composition } from 'remotion';
import { ShortVideo } from './ShortVideo';
import { RobloxVideo } from './RobloxVideo';
import { SabiasQue3D } from './components/SabiasQue3D';
import timeline from './data/timeline.json';

export const RemotionRoot = () => {
  const isSabiasQue = timeline.visualTheme === 'sabiasque-3d' || timeline.channel === 'sabiasque';
  const isRoblox = timeline.visualTheme === 'roblox' || timeline.channel === 'qps';
  const ActiveComponent = isSabiasQue ? SabiasQue3D : isRoblox ? RobloxVideo : ShortVideo;

  return (
    <>
      <Composition
        id="ShortVideo"
        component={ActiveComponent}
        durationInFrames={timeline.totalFrames}
        fps={timeline.fps}
        width={1080}
        height={1920}
      />
    </>
  );
};
