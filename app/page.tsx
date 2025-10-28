"use client";

import { type CSSProperties, useMemo, useState } from "react";
import { GlassAppleExperience } from "@/components/experience/GlassAppleExperience";
import { AsmrAudio } from "@/components/audio/AsmrAudio";
import { DURATION, keyframes } from "@/lib/timeline";

export default function Page() {
  const [time, setTime] = useState(0);

  const progress = useMemo(() => Math.min(Math.max(time / DURATION, 0), 1), [time]);
  const progressStyle = useMemo(
    () => ({ "--progress": `${(progress * 100).toFixed(2)}%` }) as CSSProperties,
    [progress]
  );

  const timeLabel = useMemo(() => formatTimecode(time, DURATION), [time]);
  const fadeVisible = time >= keyframes.fadeStart;

  return (
    <main className="app-shell">
      <h1 className="sr-only">Glass Apple ASMR Visual</h1>
      <div className="heading-overlay">
        <h1>Glass Apple</h1>
        <span>ASMR CUT</span>
      </div>
      <AsmrAudio time={time} />
      <div className="timeline-bar" style={progressStyle} />
      <span className="timecode">{timeLabel}</span>
      <div className={`fade-overlay${fadeVisible ? " visible" : ""}`} />
      <GlassAppleExperience onTimeUpdate={setTime} />
    </main>
  );
}

function formatTimecode(time: number, duration: number) {
  const clamped = Math.min(time, duration);
  const minutes = Math.floor(clamped / 60)
    .toString()
    .padStart(2, "0");
  const seconds = Math.floor(clamped % 60)
    .toString()
    .padStart(2, "0");
  const centiseconds = Math.floor((clamped % 1) * 100)
    .toString()
    .padStart(2, "0");
  return `${minutes}:${seconds}:${centiseconds}`;
}
