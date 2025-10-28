"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DURATION, keyframes } from "@/lib/timeline";

interface AsmrAudioProps {
  time: number;
}

export function AsmrAudio({ time }: AsmrAudioProps) {
  const [enabled, setEnabled] = useState(false);
  const contextRef = useRef<AudioContext | null>(null);
  const startedRef = useRef(false);
  const masterRef = useRef<GainNode | null>(null);

  const createContext = useCallback(async () => {
    if (!contextRef.current) {
      const context = new AudioContext({ latencyHint: "interactive" });
      contextRef.current = context;
    }
    const context = contextRef.current;
    if (context.state === "suspended") {
      await context.resume();
    }
    return context;
  }, []);

  const scheduleSoundscape = useCallback((context: AudioContext) => {
    if (startedRef.current) return;
    startedRef.current = true;

    const masterGain = context.createGain();
    masterGain.gain.setValueAtTime(0, context.currentTime);
    masterGain.connect(context.destination);
    masterRef.current = masterGain;

    const start = context.currentTime + 0.12;
    const end = start + DURATION + 1.2;
    masterGain.gain.linearRampToValueAtTime(0.22, start + 1.8);
    masterGain.gain.linearRampToValueAtTime(0.24, start + keyframes.sliceEnd + 0.2);
    masterGain.gain.linearRampToValueAtTime(0.18, start + keyframes.arrangeEnd + 0.6);
    masterGain.gain.linearRampToValueAtTime(0, end);

    createAmbientBed(context, masterGain, start);

    const slices = [4.1, 5.9, 7.6];
    slices.forEach((offset) => {
      scheduleSlice(context, masterGain, start + offset, { crispness: 0.85 });
      scheduleSparkle(context, masterGain, start + offset + 0.24);
    });

    scheduleFractureCrackle(context, masterGain, start + keyframes.sliceEnd + 0.4);
    scheduleDisplayChime(context, masterGain, start + keyframes.arrangeEnd + 0.3);

    setTimeout(() => {
      masterGain.disconnect();
    }, (end - context.currentTime) * 1000 + 200);
  }, []);

  const handleToggle = useCallback(async () => {
    if (enabled) {
      if (contextRef.current && masterRef.current) {
        masterRef.current.gain.linearRampToValueAtTime(0, contextRef.current.currentTime + 0.4);
      }
      setEnabled(false);
      return;
    }
    const context = await createContext();
    setEnabled(true);
    scheduleSoundscape(context);
  }, [createContext, enabled, scheduleSoundscape]);

  useEffect(() => {
    const resume = async () => {
      if (contextRef.current && contextRef.current.state === "suspended") {
        await contextRef.current.resume();
      }
    };
    window.addEventListener("pointerdown", resume, { once: true });
    return () => {
      window.removeEventListener("pointerdown", resume);
    };
  }, []);

  useEffect(() => {
    if (!enabled || !contextRef.current || !masterRef.current) return;
    if (time >= DURATION - 0.4) {
      const context = contextRef.current;
      masterRef.current.gain.cancelScheduledValues(context.currentTime);
      masterRef.current.gain.linearRampToValueAtTime(0, context.currentTime + 0.5);
    }
  }, [enabled, time]);

  return (
    <button type="button" className="sound-toggle" onClick={handleToggle}>
      {enabled ? "Sound On" : "Enable Sound"}
    </button>
  );
}

function createAmbientBed(context: AudioContext, master: GainNode, start: number) {
  const buffer = context.createBuffer(1, context.sampleRate * (DURATION + 2), context.sampleRate);
  const data = buffer.getChannelData(0);
  const silenceZones = [
    { start: keyframes.sliceStart - 0.24, end: keyframes.sliceStart + 0.26 },
    { start: 4.9, end: 5.4 },
    { start: 6.7, end: 7.1 },
  ];

  const smoothGate = (t: number, start: number, end: number) => {
    const rise = clamp((t - (start - 0.18)) / 0.18);
    const fall = clamp(((end + 0.18) - t) / 0.18);
    return clamp(1 - rise * fall);
  };

  for (let i = 0; i < data.length; i++) {
    const t = i / context.sampleRate;
    const slowNoise = Math.sin(t * 0.32) * 0.0015 + (Math.random() - 0.5) * 0.0024;
    const microFizz = (Math.random() - 0.5) * 0.0012;
    const envelope = Math.min(1, t / 2) * Math.min(1, (DURATION + 1.2 - t) / 1.5);
    let gate = 1;
    for (const zone of silenceZones) {
      gate *= smoothGate(t, zone.start, zone.end);
    }
    data[i] = (slowNoise + microFizz) * envelope * gate;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  const bedGain = context.createGain();
  bedGain.gain.setValueAtTime(0, start);
  bedGain.gain.linearRampToValueAtTime(0.042, start + 0.9);
  bedGain.gain.linearRampToValueAtTime(0.028, start + keyframes.sliceStart - 0.2);
  bedGain.gain.linearRampToValueAtTime(0.045, start + keyframes.sliceEnd + 0.8);
  bedGain.gain.linearRampToValueAtTime(0.032, start + keyframes.arrangeEnd + 0.6);
  bedGain.gain.linearRampToValueAtTime(0, start + DURATION + 1.1);
  source.connect(bedGain).connect(master);
  source.start(start);
}

const clamp = (value: number) => Math.min(Math.max(value, 0), 1);

function scheduleSlice(
  context: AudioContext,
  master: GainNode,
  when: number,
  options: { crispness: number }
) {
  const length = 0.9;
  const buffer = context.createBuffer(1, context.sampleRate * length, context.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < channel.length; i++) {
    const t = i / context.sampleRate;
    const noise = (Math.random() - 0.5) * 0.82;
    const shard = Math.sin(Math.pow(t, 0.24) * 12000) * 0.35;
    const envelope = Math.exp(-t * 12) * Math.pow(t, 0.12);
    const microNotch = Math.sin(t * 8800) * 0.08 * options.crispness;
    channel[i] = (noise * 0.28 + shard + microNotch) * envelope;
  }
  const sliceSource = context.createBufferSource();
  sliceSource.buffer = buffer;

  const sliceGain = context.createGain();
  sliceGain.gain.setValueAtTime(0, when - 0.02);
  sliceGain.gain.linearRampToValueAtTime(0.8, when + 0.02);
  sliceGain.gain.exponentialRampToValueAtTime(0.04, when + 0.42);
  sliceGain.gain.linearRampToValueAtTime(0.0001, when + 0.8);

  const filter = context.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.setValueAtTime(420, when);
  filter.Q.setValueAtTime(0.86, when);

  sliceSource.connect(filter).connect(sliceGain).connect(master);
  sliceSource.start(when - 0.02);
}

function scheduleSparkle(context: AudioContext, master: GainNode, when: number) {
  const osc = context.createOscillator();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(6400, when);
  osc.frequency.exponentialRampToValueAtTime(1800, when + 0.6);
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(0.16, when + 0.08);
  gain.gain.exponentialRampToValueAtTime(0.001, when + 0.7);
  osc.connect(gain).connect(master);
  osc.start(when);
  osc.stop(when + 0.72);
}

function scheduleFractureCrackle(context: AudioContext, master: GainNode, when: number) {
  const buffer = context.createBuffer(1, context.sampleRate * 1.4, context.sampleRate);
  const channel = buffer.getChannelData(0);
  for (let i = 0; i < channel.length; i++) {
    const t = i / context.sampleRate;
    const cluster = (Math.random() - 0.5) * (Math.exp(-t * 3.6) * 0.6);
    const ping = Math.sin(2 * Math.PI * 4400 * Math.pow(t, 0.7)) * Math.exp(-t * 6);
    channel[i] = (cluster + ping * 0.5) * 0.42;
  }
  const source = context.createBufferSource();
  source.buffer = buffer;
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, when - 0.02);
  gain.gain.linearRampToValueAtTime(0.4, when + 0.06);
  gain.gain.exponentialRampToValueAtTime(0.001, when + 1.4);
  source.connect(gain).connect(master);
  source.start(when - 0.02);
}

function scheduleDisplayChime(context: AudioContext, master: GainNode, when: number) {
  const oscA = context.createOscillator();
  const oscB = context.createOscillator();
  oscA.type = "sine";
  oscB.type = "sine";
  oscA.frequency.setValueAtTime(1680, when);
  oscB.frequency.setValueAtTime(980, when);
  oscA.frequency.exponentialRampToValueAtTime(1320, when + 1.1);
  oscB.frequency.exponentialRampToValueAtTime(610, when + 1.1);
  const gain = context.createGain();
  gain.gain.setValueAtTime(0, when);
  gain.gain.linearRampToValueAtTime(0.18, when + 0.14);
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 1.4);
  oscA.connect(gain);
  oscB.connect(gain);
  gain.connect(master);
  oscA.start(when);
  oscB.start(when + 0.02);
  oscA.stop(when + 1.5);
  oscB.stop(when + 1.5);
}
