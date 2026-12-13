import { useState } from 'react';
import { ArrowDown, ArrowUp, MapPin } from 'lucide-react';
import type { Ranking } from '../types/transport';
import { number, validations } from '../utils/dates';

type Props = { items: Ranking[]; pause: () => void };

export function StopMap({ items, pause }: Props) {
  const once = items.filter((stop) => stop.count === 1).length;
  const repeated = items.length - once;
  const [single, setSingle] = useState(!repeated);
  const fraction = (single ? once : repeated) / items.length;
  const label = single ? 'un sol cop' : 'més d’un cop';
  const percentage = fraction.toLocaleString('ca-ES', {
    style: 'percent',
    maximumFractionDigits: 0,
  });
  // A segment per named stop, with a solid arc for very dense histories.
  const segments = items.length <= 120;
  const gap = segments ? Math.min(1.3, 25 / items.length) : 0;
  return (
    <div className="stop-chart">
      <div className="stop-wheel">
        <svg viewBox="0 0 400 400" aria-hidden="true">
          <g transform="rotate(-90 200 200)">
            <circle cx="200" cy="200" r="159" fill="none" stroke="var(--orange)" strokeWidth="72" />
            <circle
              cx="200"
              cy="200"
              r="159"
              fill="none"
              stroke="var(--pine)"
              strokeWidth="72"
              pathLength="100"
              strokeDasharray={`${(100 * repeated) / items.length} 100`}
            />
            {segments && items.length > 1 && (
              <circle
                cx="200"
                cy="200"
                r="159"
                fill="none"
                stroke="var(--mint)"
                strokeWidth="74"
                pathLength="100"
                strokeDasharray={`${gap} ${100 / items.length - gap}`}
                strokeDashoffset={gap / 2}
              />
            )}
          </g>
        </svg>
        <div className="stop-share" aria-live="polite">
          <MapPin aria-hidden="true" />
          <strong>{percentage}</strong>
          <span>{label}</span>
        </div>
      </div>
      <div className="stop-legend" role="group" aria-label="Validacions per parada">
        {[false, true].map((isSingle) => {
          const count = isSingle ? once : repeated;
          if (!count) return null;
          return (
            <button
              key={String(isSingle)}
              disabled={!once || !repeated}
              aria-pressed={single === isSingle}
              data-single={isSingle}
              onClick={() => {
                pause();
                setSingle(isSingle);
              }}
            >
              {number(count)} {isSingle ? 'un sol cop' : 'més d’un cop'}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function AllStops({ items, pause }: Props) {
  const [open, setOpen] = useState(false);
  if (items.length <= 5) return null;
  return (
    <>
      <button
        className="text-button more"
        aria-expanded={open}
        onClick={() => {
          pause();
          setOpen(!open);
        }}
      >
        {open ? <ArrowUp size={18} /> : <ArrowDown size={18} />}
        {open ? 'Amaga la llista' : 'Consulta totes les parades'}
      </button>
      {open && (
        <ul className="all-stops" tabIndex={0} aria-label="Validacions per parada">
          {items.map(({ name, count }) => (
            <li key={name}>
              <span>{name}</span>
              <b>{validations(count)}</b>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
