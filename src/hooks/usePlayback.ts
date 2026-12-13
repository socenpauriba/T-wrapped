import { useEffect, useRef, useState } from 'react';

export function usePlayback(
  index: number,
  duration: number,
  advance: () => void,
  reduced: boolean
) {
  const [paused, setPaused] = useState(reduced);
  const [hidden, setHidden] = useState(document.hidden);
  const progress = useRef(0);
  const bar = useRef<HTMLSpanElement>(null);
  const callback = useRef(advance);
  callback.current = advance;
  const stopped = paused || hidden;
  useEffect(() => {
    const onChange = () => setHidden(document.hidden);
    document.addEventListener('visibilitychange', onChange);
    return () => document.removeEventListener('visibilitychange', onChange);
  }, []);
  useEffect(() => {
    progress.current = 0;
    if (bar.current) bar.current.style.transform = 'scaleX(0)';
    window.scrollTo(0, 0);
  }, [index]);
  useEffect(() => {
    if (stopped || duration === 0) return;
    let last = performance.now();
    let frame = 0;
    function update(now: number) {
      progress.current = Math.min(1, progress.current + Math.max(0, now - last) / duration);
      last = now;
      if (bar.current) bar.current.style.transform = `scaleX(${progress.current})`;
      if (progress.current >= 1) callback.current();
      else frame = requestAnimationFrame(update);
    }
    frame = requestAnimationFrame(update);
    // Let readers finish long charts on small screens at their own pace.
    const reading = () => {
      if (window.scrollY > 40) setPaused(true);
    };
    window.addEventListener('scroll', reading, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', reading);
    };
  }, [index, duration, stopped]);
  return {
    bar,
    progress,
    stopped,
    toggle: () => setPaused((v) => !v),
    pause: () => setPaused(true),
  };
}
