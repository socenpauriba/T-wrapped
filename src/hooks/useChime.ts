import { useEffect, useRef, useState } from 'react';

// Short, locally synthesized station cues. Only create audio after a tap.
export function useChime(scene: number, paused: boolean) {
  const audio = useRef<AudioContext | null>(null);
  const [enabled, setEnabled] = useState(false);
  const toggle = () => {
    if (!audio.current && window.AudioContext) audio.current = new AudioContext();
    if (!audio.current) return;
    if (!enabled) void audio.current.resume();
    setEnabled((v) => !v);
  };
  useEffect(
    () => () => {
      void audio.current?.close();
    },
    []
  );
  useEffect(() => {
    if (!enabled || paused || !audio.current) return;
    const ctx = audio.current;
    const tones = scene === 0 ? [0, 7, 12, 16, 19, 24] : [0, [7, 12, 16, 9, 14][scene % 5]];
    const volume = ctx.createGain();
    volume.gain.value = 0.065;
    volume.connect(ctx.destination);
    tones.forEach((note, i) => {
      const time = ctx.currentTime + i * (scene === 0 ? 0.25 : 0.13);
      const oscillator = ctx.createOscillator();
      const envelope = ctx.createGain();
      oscillator.frequency.value = 261.63 * Math.pow(2, note / 12);
      envelope.gain.setValueAtTime(0, time);
      envelope.gain.linearRampToValueAtTime(0.9, time + 0.018);
      envelope.gain.exponentialRampToValueAtTime(0.001, time + 0.68);
      oscillator.connect(envelope);
      envelope.connect(volume);
      oscillator.start(time);
      oscillator.stop(time + 0.7);
    });
    return () => {
      volume.disconnect();
    };
  }, [scene, enabled, paused]);
  return { enabled, toggle };
}
