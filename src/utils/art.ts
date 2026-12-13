export const ink = '#061d1a';
export const mint = '#a4f3d5';
export const pine = '#004d45';
export const lime = '#c1ff4a';
export const orange = '#ff5a28';
export const pink = '#ff9fd6';
export const teal = '#009889';
export const paper = '#fffdf1';

type Point = [number, number, number];
const ta = Math.PI * 2;

// A stack of elliptical sections along a curved spine. The z coordinate
// varies the diameter in perspective. Order determines the overpasses.
const spine: Point[] = [
  [1360, 100, 90],
  [1110, 184, 91],
  [672, 214, 137],
  [390, 390, 127],
  [253, 333, 110],
  [295, 188, 104],
  [510, 146, 105],
  [705, 297, 124],
  [684, 530, 157],
  [382, 771, 172],
  [164, 783, 130],
  [125, 630, 114],
  [309, 528, 115],
  [611, 613, 120],
  [1080, 739, 141],
  [1220, 900, 130],
];

function sample(points: Point[], t: number) {
  const i = Math.floor(t);
  const a = points[i],
    b = points[i + 1],
    c = points[i + 2],
    d = points[i + 3];
  const u = t - i;
  return b.map(
    (v, k) =>
      v +
      0.5 *
        u *
        (c[k] -
          a[k] +
          u * (2 * a[k] - 5 * v + 4 * c[k] - d[k] + u * (3 * (v - c[k]) + d[k] - a[k])))
  );
}

export function drawCoil(
  ctx: CanvasRenderingContext2D,
  color: string,
  edge: string,
  phase: number
) {
  const points = spine.map(
    ([x, y, r], i): Point => [
      86 + x * 0.94 + 21 * Math.sin(phase + i * 0.82),
      111 + y * 0.79 + 21 * Math.cos(phase + i),
      r * 0.93 + 9 * Math.cos(phase + 2 * i),
    ]
  );
  ctx.fillStyle = color;
  ctx.strokeStyle = edge;
  ctx.lineWidth = 3.2;
  for (let t = 0; t < points.length - 3; ) {
    const [x, y, r] = sample(points, t);
    const [x1, y1] = sample(points, Math.min(t + 0.001, points.length - 3.00001));
    const dx = x1 - x,
      dy = y1 - y;
    const angle = Math.atan2(dy, dx) + 0.34 * Math.sin(phase + t);
    const depth = 0.55 + 0.31 * Math.sin(t * 1.83 + phase);
    ctx.beginPath();
    ctx.ellipse(x, y, r * depth, r, angle, 0, ta);
    ctx.fill();
    ctx.stroke();
    t += Math.min(0.06, 0.0095 / Math.max(0.05, Math.hypot(dx, dy)));
  }
}

export function burst(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  color: string,
  n = 16
) {
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < 2 * n; i++) {
    const radius = r * (i % 2 ? 0.78 : 1);
    ctx.lineTo(
      x + radius * Math.cos((ta * i) / (2 * n)),
      y + radius * Math.sin((ta * i) / (2 * n))
    );
  }
  ctx.closePath();
  ctx.fill();
}
