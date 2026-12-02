import React from 'react';
import { Composition } from 'remotion';
import { ShortVideo } from './ShortVideo';
import timeline from './data/timeline.json';

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="ShortVideo"
        component={ShortVideo}
        durationInFrames={timeline.totalFrames}
        fps={timeline.fps}
        width={1080}
        height={1920}
      />
    </>
  );
};
