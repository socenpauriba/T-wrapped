import cardFront from '../assets/t-wrapped-card.svg';
import type { TransportSummary } from '../types/transport';
import type { Comparison, Wrapped } from './years';
import { agencyName } from './analyzeData';
import { pine, burst, drawCoil, ink, mint, lime, orange, paper, pink } from './art';
import { number, quantity, yearRange } from './dates';

export const posters = [
  { name: 'Menta', bg: mint, fg: ink, art: lime, accent: orange, block: ink, inside: lime },
  { name: 'Taronja', bg: orange, fg: ink, art: pink, accent: lime, block: pine, inside: paper },
  { name: 'Fosc', bg: ink, fg: lime, art: mint, accent: pink, block: lime, inside: ink },
];

export function drawPoster(
  canvas: HTMLCanvasElement,
  card: CanvasImageSource,
  s: Wrapped,
  theme: number,
  privateMode: boolean,
  demo: boolean
) {
  canvas.width = 1080;
  canvas.height = 1920;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas no disponible');
  const ctx = context;
  const { bg, fg, art, accent, block, inside } = posters[theme];
  const comparing = 'years' in s;
  const text = (
    value: string,
    x: number,
    y: number,
    size: number,
    width: number,
    weight = 800,
    color = fg,
    align: CanvasTextAlign = 'left'
  ) => {
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.font = `${weight} ${size}px Archivo, sans-serif`;
    ctx.letterSpacing = `${-size * 0.035}px`;
    // Keep room for the right-aligned counts, even with long operator names.
    const max = width * 1.32;
    if (value.length > 14 && ctx.measureText(value).width > max) {
      while (value.length && ctx.measureText(value + '…').width > max) value = value.slice(0, -1);
      value += '…';
    }
    ctx.fillText(value, x, y, width);
  };
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1080, 1920);
  ctx.save();
  ctx.translate(478, comparing ? -95 : -2);
  ctx.scale(0.77, 0.77);
  drawCoil(ctx, art, ink, theme * 1.75 + 1.3);
  ctx.restore();

  ctx.save();
  ctx.translate(786, 366);
  ctx.rotate((-13 * Math.PI) / 180);
  ctx.shadowColor = '#002c2659';
  ctx.shadowBlur = 25;
  ctx.shadowOffsetY = 16;
  ctx.drawImage(card, -243, -153, 486, 306);
  ctx.restore();
  ctx.save();
  ctx.translate(923, 138);
  ctx.rotate((13 * Math.PI) / 180);
  burst(ctx, 0, 0, 127, accent, 17);
  if (comparing) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 14;
    ctx.lineJoin = ctx.lineCap = 'round';
    ctx.stroke(new Path2D('M-54 -22H54L22 -54M54 22H-54L-22 54'));
  } else {
    text(yearRange(s.first.date, s.last.date), 0, 23, 66, 181, 900, ink, 'center');
  }
  ctx.restore();

  text('T-Wrapped', 65, 126, 78, 435, 900);
  if (demo) text('Exemple', 68, 182, 36, 250, 700);
  if (comparing) {
    drawComparison(s);
  } else {
    drawAnnual(s);
  }
  ctx.fillStyle = fg;
  ctx.fillRect(68, 1811, 944, 3);
  text('t-wrapped.nuvol.cat', 68, 1872, 38, 406, 800);
  text('Fet amb', 728, 1872, 34, 136, 600, fg, 'right');
  ctx.save();
  ctx.translate(741, 1844);
  ctx.fillStyle = '#e33349';
  ctx.fill(new Path2D('M16 30C10 24 0 17 0 10C0 0 11 -3 16 6C21 -3 32 0 32 10C32 17 22 24 16 30Z'));
  ctx.restore();
  text('per Nuvol.cat', 786, 1872, 34, 226, 700);

  function drawComparison({ years, period, stations }: Comparison) {
    text(number(years.length), 50, 467, 298, 463, 900);
    text('anys', 65, 558, 100, 435, 900);
    text(period, 68, 676, Math.min(47, 1780 / period.length), 944, 700);
    ctx.fillStyle = block;
    ctx.fillRect(0, 727, 1080, 745);
    text('Any', 68, 812, 38, 170, 700, inside);
    text('Validacions', 536, 812, 38, 240, 700, inside, 'right');
    text('Dies actius', 790, 812, 38, 225, 700, inside, 'right');
    text('Parades', 1012, 812, 38, 180, 700, inside, 'right');
    const height = 595 / years.length;
    const size = Math.min(80, height * 0.49);
    const max = Math.max(...years.map(({ summary }) => summary.total));
    years.forEach(({ year, summary }, i) => {
      const top = 850 + height * i;
      const y = top + height * 0.44 + size * 0.32;
      text(String(year), 68, y, size, 211, 900, inside);
      text(number(summary.total), 536, y, size, 222, 900, inside, 'right');
      text(number(summary.activeDays), 790, y, size, 194, 800, inside, 'right');
      text(
        summary.stations.length ? number(summary.stations.length) : '–',
        1012,
        y,
        size,
        192,
        800,
        inside,
        'right'
      );
      ctx.fillStyle = inside;
      ctx.fillRect(
        68,
        top + height * 0.8,
        (944 * summary.total) / max,
        Math.min(11, height * 0.07)
      );
    });
    const top = stations[0];
    if (!privateMode && top && top.total !== stations[1]?.total) {
      text('Parada amb més validacions en total', 68, 1580, 44, 944, 600);
      text(top.name, 65, 1713, 112, 950, 900);
    } else if (years.every((y) => y.summary.stations.length)) {
      text('Parades en comú', 68, 1580, 44, 944, 600);
      text(number(stations.filter((s) => s.counts.every(Boolean)).length), 65, 1733, 147, 950, 900);
    } else {
      text('La ratxa més llarga', 68, 1580, 44, 944, 600);
      text(
        quantity(Math.max(...years.map((y) => y.summary.streak.length)), 'dia', 'dies'),
        65,
        1733,
        136,
        950,
        900
      );
    }
  }

  function drawAnnual(s: TransportSummary) {
    text(number(s.total), 50, 467, 298, 465, 900);
    text(s.total === 1 ? 'validació' : 'validacions', 65, 558, 79, 438, 900);
    ctx.fillStyle = fg;
    ctx.fillRect(68, 710, 944, 4);
    const values = [
      [s.activeDays, s.activeDays === 1 ? 'dia actiu' : 'dies actius'],
      [s.stations.length, s.stations.length === 1 ? 'parada' : 'parades'],
      [s.streak.length, s.streak.length === 1 ? 'dia de ratxa' : 'dies de ratxa'],
    ] as const;
    values.forEach(([n, label], i) => {
      text(number(n), 68 + i * 324, 875, 132, 290, 900);
      text(label, 68 + i * 324, 940, 43, 288, 700);
    });
    const operators = privateMode || !s.stations.length;
    const items = (operators ? s.agencies : s.stations).slice(0, 5);
    ctx.fillStyle = block;
    ctx.fillRect(0, 1013, 1080, 568);
    if (items.length) {
      text(
        operators ? 'Les meves operadores' : 'Les meves parades',
        68,
        1109,
        59,
        735,
        900,
        inside
      );
      text('Validacions', 1012, 1108, 34, 201, 600, inside, 'right');
      items.forEach(({ name, count }, i) => {
        const y = 1122 + (i + 1) * (397 / (items.length + 0.15));
        text(
          String(items.findIndex((item) => item.count === count) + 1),
          68,
          y,
          49,
          60,
          700,
          inside
        );
        text(operators ? agencyName(name) : name, 145, y, 55, 688, 800, inside);
        text(number(count), 1012, y, 53, 150, 900, inside, 'right');
      });
    } else {
      text('He validat la T-Mobilitat', 68, 1230, 65, 944, 800, inside);
      text(quantity(s.activeDays, 'dia', 'dies diferents'), 62, 1430, 152, 944, 900, inside);
    }
    const mainOperator =
      !operators && s.agencies.length && s.agencies[0].count !== s.agencies[1]?.count;
    text(mainOperator ? 'Operadora més freqüent' : 'Rècord en un sol dia', 68, 1670, 39, 920, 600);
    text(
      mainOperator
        ? agencyName(s.agencies[0].name)
        : quantity(s.days.get(s.records[0])!, 'validació', 'validacions'),
      65,
      1757,
      77,
      950,
      900
    );
  }
}

export async function makePoster(s: Wrapped, theme: number, privateMode: boolean, demo: boolean) {
  const card = new Image();
  card.src = cardFront;
  await Promise.all([
    card.decode(),
    document.fonts.load('900 80px Archivo'),
    document.fonts.load('600 40px Archivo'),
  ]);
  const canvas = document.createElement('canvas');
  drawPoster(canvas, card, s, theme, privateMode, demo);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error())), 'image/png')
  );
  const period =
    'years' in s
      ? 'comparativa-' + s.years.map((y) => y.year).join('-')
      : yearRange(s.first.date, s.last.date);
  return new File([blob], `T-Wrapped-${period}${demo ? '-exemple' : ''}.png`, {
    type: 'image/png',
  });
}
