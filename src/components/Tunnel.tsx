import { useEffect, useRef } from 'react';
import { ink, lime, mint, orange, paper } from '../utils/art';

type Props = {
  year: string;
  comparing: boolean;
  paused: boolean;
  reduced: boolean;
  progress: React.MutableRefObject<number>;
};

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const smooth = (x: number) => clamp(x) ** 2 * (3 - 2 * clamp(x));

// The gates are sections of a twisting tunnel. Project each at its own depth
// and offset the vanishing point as the camera travels around two curves.
function render(ctx: CanvasRenderingContext2D, width: number, height: number, t: number) {
  const scale = Math.min(width, height);
  const palette = [lime, mint, paper];
  const distance = 3 * t + 12 * smooth((t - 0.05) / 0.93);
  const roll = 0.62 * Math.sin(t * 6.28) + t * 0.36;
  const sway = Math.sin(t * 9.42) * scale * 0.17;
  const lift = Math.sin(t * 6.28) * scale * 0.13;
  ctx.fillStyle = ink;
  ctx.fillRect(0, 0, width, height);
  ctx.save();
  ctx.translate(width / 2, height / 2);
  for (let i = 40; i >= 0; i--) {
    const z = i + 1 - distance;
    if (z < 0.12) continue;
    const size = (scale * 1.77) / z;
    const depth = 1 - 1 / (1 + z * 0.18);
    ctx.save();
    ctx.translate(sway * depth + Math.sin(i * 0.27) * scale * 0.09 * depth, lift * depth);
    ctx.rotate(roll + 0.136 * i);
    ctx.scale(size, size);
    ctx.lineWidth = i % 4 === 0 ? 0.061 : 0.019;
    ctx.strokeStyle = palette[Math.floor(i / 6) % palette.length];
    ctx.globalAlpha = Math.max(0.06, 1 - z / 27) * (1 - smooth((t - 0.66) / 0.32));
    ctx.beginPath();
    ctx.roundRect(-0.56, -0.44, 1.12, 0.88, 0.18);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = ctx.strokeStyle;
      for (const x of [-0.21, 0, 0.21]) {
        ctx.beginPath();
        ctx.arc(x, 0.44, 0.048, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }
  ctx.restore();
  const r =
    scale * (0.01 + 0.028 * smooth(t / 0.32)) +
    Math.hypot(width, height) * 0.58 * smooth((t - 0.86) / 0.14);
  ctx.fillStyle = orange;
  ctx.beginPath();
  ctx.arc(
    width / 2 + sway * (1 - smooth(t / 0.52)),
    height / 2 + lift * (1 - smooth(t / 0.52)),
    r,
    0,
    Math.PI * 2
  );
  ctx.fill();
}

export function Tunnel({ year, comparing, paused, progress, reduced }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (reduced) return;
    const el = canvas.current!;
    const ctx = el.getContext('2d')!;
    let frame = 0;
    function draw() {
      const t = progress.current;
      render(ctx, el.width, el.height, t);
      if (!paused) frame = requestAnimationFrame(draw);
    }
    const observer = new ResizeObserver(() => {
      cancelAnimationFrame(frame);
      const ratio = Math.min(2, window.devicePixelRatio);
      el.width = el.clientWidth * ratio;
      el.height = el.clientHeight * ratio;
      draw();
    });
    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [paused, progress, reduced]);
  return (
    <>
      {!reduced && <canvas className="tunnel-art" ref={canvas} aria-hidden="true" />}
      <h1 className="tunnel-heading">
        {comparing ? (
          <>
            <strong>{year}</strong> en moviment.
          </>
        ) : (
          <>
            <span>Els teus viatges del </span>
            <strong>{year}</strong>
          </>
        )}
      </h1>
    </>
  );
}
