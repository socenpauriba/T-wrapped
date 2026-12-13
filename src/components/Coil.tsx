import { useEffect, useRef } from 'react';
import { drawCoil, ink, lime } from '../utils/art';

export function Coil({
  color = lime,
  edge = ink,
  paused = false,
}: {
  color?: string;
  edge?: string;
  paused?: boolean;
}) {
  const el = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = el.current!;
    const ctx = canvas.getContext('2d')!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0,
      last = 0,
      phase = 0;
    function draw() {
      ctx.setTransform(canvas.width / 1000, 0, 0, canvas.height / 1000, 0, 0);
      ctx.clearRect(0, 0, 1000, 1000);
      drawCoil(ctx, color, edge, phase);
    }
    function animate(now: number) {
      frame = requestAnimationFrame(animate);
      if (now - last < 32) return;
      phase += Math.min(50, now - last) * 0.0007;
      last = now;
      draw();
    }
    function update() {
      cancelAnimationFrame(frame);
      const size = Math.min(1800, Math.ceil(canvas.clientWidth * window.devicePixelRatio));
      canvas.width = canvas.height = size;
      draw();
      if (!paused && !reduced.matches && size && !document.hidden)
        frame = requestAnimationFrame(animate);
    }
    const resize = new ResizeObserver(update);
    resize.observe(canvas);
    reduced.addEventListener('change', update);
    document.addEventListener('visibilitychange', update);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener('visibilitychange', update);
      reduced.removeEventListener('change', update);
      resize.disconnect();
    };
  }, [color, edge, paused]);
  return <canvas aria-hidden="true" ref={el} className="coil" />;
}
