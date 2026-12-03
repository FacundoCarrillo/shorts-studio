import React from 'react';
import { Composition } from 'remotion';
import { ShortVideo } from './ShortVideo';
import { RobloxVideo } from './RobloxVideo';
import timeline from './data/timeline.json';

export const RemotionRoot = () => {
  const isRoblox = timeline.visualTheme === 'roblox' || timeline.channel === 'qps';

  return (
    <>
      <Composition
        id="ShortVideo"
        component={isRoblox ? RobloxVideo : ShortVideo}
        durationInFrames={timeline.totalFrames}
        fps={timeline.fps}
        width={1080}
        height={1920}
      />
    </>
  );
};
