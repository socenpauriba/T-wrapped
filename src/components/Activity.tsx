import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { dayMs, formatDay, isoDay, monthNames, two, upperFirst, validations } from '../utils/dates';
import type { TransportSummary } from '../types/transport';

type ActivityProps = { summary: TransportSummary; pause: () => void };

export function StreakChart({ summary: s, pause }: ActivityProps) {
  const { streak, days } = s;
  const [page, setPage] = useState(0);
  // Keep the labels legible, with an even number of days on long streaks.
  const pages = Math.ceil(streak.length / 14);
  const size = Math.ceil(streak.length / pages);
  const offset = page * size;
  const padding = Math.max(0, Math.ceil((7 - streak.length) / 2));
  const start = Date.parse(streak.length === 1 ? s.records[0] : streak.start);
  const length = Math.min(size, streak.length - offset) + padding * 2;
  const dates = Array.from({ length }, (_, i) => isoDay(start + (offset + i - padding) * dayMs));
  const turn = (direction: number) => {
    pause();
    setPage(page + direction);
  };
  const fullYear = dates[0].slice(0, 4) !== dates[dates.length - 1].slice(0, 4);
  return (
    <div>
      {pages > 1 && (
        <div className="streak-controls">
          <button
            className="round"
            aria-label="Dies anteriors"
            disabled={page === 0}
            onClick={() => turn(-1)}
          >
            <ChevronLeft />
          </button>
          <span>
            Dies {offset + 1} a {offset + length} de la ratxa
          </span>
          <button
            className="round"
            aria-label="Dies següents"
            disabled={page === pages - 1}
            onClick={() => turn(1)}
          >
            <ChevronRight />
          </button>
        </div>
      )}
      <Bars
        key={page}
        values={dates.map((d) => days.get(d) ?? 0)}
        labels={dates.map((d) => String(Number(d.slice(-2))))}
        fullLabels={dates.map((d) => formatDay(d, fullYear))}
        pause={pause}
        inset={padding}
      />
    </div>
  );
}

export function Bars({
  values,
  labels,
  fullLabels = labels,
  pause,
  inset = 0,
}: {
  inset?: number;
  values: number[];
  labels: string[];
  fullLabels?: string[];
  pause: () => void;
}) {
  const highlight = values.slice(inset, values.length - inset);
  const peak = Math.max(...highlight);
  const max = Math.max(...values);
  const [selected, setSelected] = useState(inset + highlight.indexOf(peak));
  return (
    <div className="chart">
      <div className="bars" aria-hidden="true">
        {values.map((n, i) => (
          <div
            className="bar-col"
            key={i}
            data-context={i < inset || i >= values.length - inset}
            data-top={n === peak}
            data-selected={i === selected}
            onClick={() => {
              pause();
              setSelected(i);
            }}
            onPointerMove={(e) => {
              if (e.pointerType === 'mouse') setSelected(i);
            }}
          >
            <div
              className="bar"
              style={{ height: `${Math.max((n / max) * 90, 1.5)}%`, animationDelay: `${i * 22}ms` }}
            />
            <span>{labels[i]}</span>
          </div>
        ))}
      </div>
      <input
        type="range"
        aria-label="Explora el gràfic"
        min={0}
        max={values.length - 1}
        value={selected}
        aria-valuetext={`${fullLabels[selected]}, ${validations(values[selected])}`}
        onChange={(e) => {
          pause();
          setSelected(Number(e.target.value));
        }}
      />
      <div className="chart-label">
        <strong>{fullLabels[selected]}</strong>
        <span>{validations(values[selected])}</span>
      </div>
    </div>
  );
}

export function MonthlyChart({ summary: s, pause }: ActivityProps) {
  const [year, setYear] = useState(s.months[0].name.slice(0, 4));
  const years = [...new Set(s.months.map((m) => m.name.slice(0, 4)))].sort();
  const counts = new Map(s.months.map((m) => [m.name, m.count]));
  const values = monthNames.map((_, i) => counts.get(`${year}-${two(i + 1)}`) ?? 0);
  return (
    <div>
      {years.length > 1 && (
        <select
          aria-label="Any del gràfic"
          value={year}
          onChange={(event) => {
            pause();
            setYear(event.target.value);
          }}
        >
          {years.map((y) => (
            <option key={y}>{y}</option>
          ))}
        </select>
      )}
      <Bars
        key={year}
        values={values}
        labels={monthNames.map((m) => m.slice(0, 3))}
        fullLabels={monthNames.map(upperFirst)}
        pause={pause}
      />
    </div>
  );
}
