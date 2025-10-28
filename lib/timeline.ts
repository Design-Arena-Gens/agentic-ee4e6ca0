export const DURATION = 15;

export interface TimelineState {
  time: number;
  duration: number;
  normalized: number;
  establishProgress: number;
  sliceProgress: number;
  fractureProgress: number;
  arrangeProgress: number;
  fadeProgress: number;
}

const establishEnd = 3.2;
const sliceStart = 3.2;
const sliceEnd = 8.0;
const fractureEnd = 12.4;
const arrangeEnd = 13.0;
const fadeStart = 14.6;

export const keyframes = {
  establishEnd,
  sliceStart,
  sliceEnd,
  fractureEnd,
  arrangeEnd,
  fadeStart,
};

export function computeTimeline(time: number, duration = DURATION): TimelineState {
  const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1);
  return {
    time,
    duration,
    normalized: clamp01(time / duration),
    establishProgress: clamp01(time / establishEnd),
    sliceProgress: clamp01((time - sliceStart) / (sliceEnd - sliceStart)),
    fractureProgress: clamp01((time - sliceEnd) / (fractureEnd - sliceEnd)),
    arrangeProgress: clamp01((time - fractureEnd) / (arrangeEnd - fractureEnd)),
    fadeProgress: clamp01((time - fadeStart) / (duration - fadeStart)),
  };
}
