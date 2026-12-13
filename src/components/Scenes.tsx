import { useEffect, useRef } from 'react';
import { ArrowDownRight, Ticket, TrainFront } from 'lucide-react';
import type { Ranking, TransportSummary } from '../types/transport';
import { agencyName } from '../utils/analyzeData';
import {
  dateRange,
  formatDay,
  monthNames,
  number,
  quantity,
  times,
  two,
  upperFirst,
  validations,
  weekdayNames,
} from '../utils/dates';
import { StreakChart, Bars, MonthlyChart } from './Activity';
import { Coil } from './Coil';
import { pine, orange, pink } from '../utils/art';

import { type Chapter, type Question } from '../utils/chapters';
import { AllStops, StopMap } from './StopMap';
function Counter({ n, paused }: { n: number; paused: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  const elapsed = useRef(0);
  useEffect(() => {
    if (paused || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      elapsed.current = 1;
      if (ref.current) ref.current.textContent = number(n);
      return;
    }
    if (elapsed.current === 1) return;
    let last = performance.now(),
      frame = 0;
    function tick(now: number) {
      elapsed.current = Math.min(1, elapsed.current + Math.max(0, now - last) / 1250);
      last = now;
      if (ref.current)
        ref.current.textContent = number(Math.round(n * (1 - (1 - elapsed.current) ** 3)));
      if (elapsed.current < 1) frame = requestAnimationFrame(tick);
    }
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [n, paused]);
  return (
    <span ref={ref} aria-label={number(n)}>
      {number(n)}
    </span>
  );
}

function RankingList({ items, agency = false }: { items: Ranking[]; agency?: boolean }) {
  return (
    <ol className="ranking">
      {items.slice(0, 5).map(({ name, count }, i) => (
        <li key={name} style={{ animationDelay: `${0.12 * i}s` }}>
          <span>{items.findIndex((v) => v.count === count) + 1}</span>
          <strong>{agency ? agencyName(name) : name}</strong>
          <span>{number(count)}</span>
        </li>
      ))}
    </ol>
  );
}

const tops = (values: number[]) =>
  values.map((n, i) => (n === Math.max(...values) ? i : -1)).filter((i) => i >= 0);
const hourLabel = (hour: number) => `${two(hour)}–${two((hour + 1) % 24)} h`;

function TrackArt() {
  return (
    <svg
      className="rails"
      viewBox="0 0 1400 800"
      aria-hidden="true"
      fill="none"
      preserveAspectRatio="xMidYMid slice"
    >
      {[0, 1, 2, 3, 4, 5].map((i) => (
        <path
          key={i}
          transform={`translate(0 ${i * 55})`}
          d="M-200 595 H170 Q235 595 295 535 L645 185 Q705 125 775 125 H930 Q990 125 1045 180 L1330 465 Q1385 520 1475 520 H1680"
          stroke="currentColor"
          strokeWidth="32"
          pathLength="1"
        />
      ))}
    </svg>
  );
}

type SceneProps = {
  chapter: Chapter;
  summary: TransportSummary;
  stopped: boolean;
  pause: () => void;
  guess?: boolean;
};

export function Quiz({
  question,
  answer,
  period,
}: {
  question: Question;
  answer: (value: string) => void;
  period?: string;
}) {
  return (
    <div className="spread">
      <div className="copy">
        {period && <p>{period}</p>}
        <h1>{question.title}</h1>
      </div>
      <div className="answers">
        {question.options.map((option) => (
          <button key={option} onClick={() => answer(option)}>
            {option}
            <ArrowDownRight />
          </button>
        ))}
      </div>
    </div>
  );
}

export function Scenes({ chapter, summary: s, stopped, pause, guess }: SceneProps) {
  const { first, streak, total, transfers } = s;
  const feedback = guess === undefined ? '' : guess ? 'L’has encertada!' : 'La resposta era…';
  switch (chapter) {
    case 'first':
      return (
        <>
          <TrackArt />
          <div className="ticket">
            <div className="ticket-top">
              <TrainFront />
              Primera validació
              <Ticket />
            </div>
            <h1 className={(first.station || first.agency).length > 20 ? 'small-title' : ''}>
              {first.station || agencyName(first.agency) || 'T-Mobilitat'}
            </h1>
            <p>
              {upperFirst(formatDay(first.date, true))}
              <span>{first.time.slice(0, 5)} h</span>
            </p>
          </div>
        </>
      );
    case 'total':
      return (
        <>
          <div className="side-coil">
            <Coil color={orange} paused={stopped} />
          </div>
          <div className="hero-stat">
            <p>Has validat la T-Mobilitat</p>
            <h1 className={total > 999 ? 'wide-number' : ''}>
              <Counter n={total} paused={stopped} />
            </h1>
            <h2>{total === 1 ? 'vegada' : 'vegades'}</h2>
            <p>En {quantity(s.activeDays, 'dia', 'dies diferents')}.</p>
          </div>
        </>
      );
    case 'reach': {
      const count = s.stations.length;
      return (
        <div className="spread">
          <div className="copy">
            <p>Has validat a</p>
            <h1>
              <Counter n={count} paused={stopped} /> {count === 1 ? 'parada' : 'parades diferents'}
            </h1>
            {!!s.unknownStations && (
              <p className="unknown">{validations(s.unknownStations)} sense parada identificada.</p>
            )}
            <AllStops items={s.stations} pause={pause} />
          </div>
          <StopMap items={s.stations} pause={pause} />
        </div>
      );
    }
    case 'days':
      return (
        <div className="spread">
          <div className="copy">
            <p>La teva ratxa més llarga</p>
            <h1>
              {quantity(streak.length, 'dia', 'dies')}
              {streak.length === 1 ? '' : ' seguits'}
            </h1>
            <p>
              {streak.length > 1
                ? `${dateRange(streak.start, streak.end)}.`
                : 'Sempre has deixat passar algun dia entre validacions.'}
            </p>
          </div>
          <StreakChart summary={s} pause={pause} />
        </div>
      );
    case 'month': {
      const highest = s.months[0];
      const ties = s.months.filter((m) => m.count === highest.count);
      const month = monthNames[Number(highest.name.slice(-2)) - 1];
      return (
        <div className="spread">
          <div className="copy">
            <p>{ties.length > 1 ? 'Empat al capdamunt' : 'El mes amb més validacions'}</p>
            <h1>{ties.length > 1 ? `${ties.length} mesos` : upperFirst(month)}</h1>
            <p>
              {ties.length > 1
                ? `${validations(highest.count)} en cadascun.`
                : `Hi has fet ${validations(highest.count)}.`}
            </p>
          </div>
          <MonthlyChart summary={s} pause={pause} />
        </div>
      );
    }
    case 'week': {
      const peaks = tops(s.weekdays);
      const weekend = s.weekdays[5] + s.weekdays[6];
      return (
        <div className="spread">
          <div className="copy">
            <p>
              {feedback ||
                (peaks.length === 1 ? 'El teu dia més mogut' : 'Els teus dies més moguts')}
            </p>
            <h1>
              {peaks.length === 1
                ? upperFirst(weekdayNames[peaks[0]])
                : `${peaks.length} dies empatats`}
            </h1>
            <p>
              {weekend === 0
                ? 'Totes les validacions són de dilluns a divendres.'
                : `Els caps de setmana has validat ${times(weekend)}.`}
            </p>
          </div>
          <Bars
            values={s.weekdays}
            labels={['dl', 'dt', 'dc', 'dj', 'dv', 'ds', 'dg']}
            fullLabels={weekdayNames.map(upperFirst)}
            pause={pause}
          />
        </div>
      );
    }
    case 'hours': {
      const peaks = tops(s.hours);
      return (
        <div className="spread">
          <div className="copy">
            <p>{peaks.length === 1 ? 'La teva hora punta' : 'Les teves hores punta'}</p>
            <h1 className="time-title">
              {peaks.length > 2
                ? `${peaks.length} franges`
                : peaks.map((h) => <span key={h}>{hourLabel(h)}</span>)}
            </h1>
            <p>
              {validations(s.hours[peaks[0]])}
              {peaks.length > 1 ? ' a cada franja' : ''}.
            </p>
          </div>
          <Bars
            values={s.hours}
            labels={s.hours.map((_, i) => (i % 4 === 0 ? two(i) : ''))}
            fullLabels={s.hours.map((_, i) => hourLabel(i))}
            pause={pause}
          />
        </div>
      );
    }
    case 'stations': {
      const top = s.stations[0];
      const tied = top.count === s.stations[1]?.count;
      return (
        <div className="spread">
          <div className="copy">
            <p>{feedback || (tied ? 'Les parades més freqüents' : 'La teva parada de sempre')}</p>
            <h1 className={top.name.length > 16 ? 'small-title' : ''}>
              {tied ? quantity(s.stations.length, 'parada', 'parades') : top.name}
            </h1>
            <p>
              {tied
                ? `Empat amb ${validations(top.count)}.`
                : `Hi has validat ${times(top.count)}.`}
            </p>
          </div>
          <RankingList items={s.stations} />
        </div>
      );
    }
    case 'agencies': {
      const top = s.agencies[0];
      const name = agencyName(top.name);
      const tied = top.count === s.agencies[1]?.count;
      return (
        <div className="spread">
          <div className="copy">
            <p>{tied ? 'Les operadores més freqüents' : 'L’operadora que més has fet servir'}</p>
            <h1 className={name.length > 20 ? 'small-title' : ''}>
              {tied ? quantity(s.agencies.length, 'operadora', 'operadores') : name}
            </h1>
            <p>
              {tied
                ? `Empat amb ${validations(top.count)}.`
                : `${top.count} de ${total} validacions.`}{' '}
              {s.unknownAgencies > 0 && `Hi ha ${validations(s.unknownAgencies)} sense operadora.`}
            </p>
          </div>
          <RankingList items={s.agencies} agency />
        </div>
      );
    }
    case 'transfers':
      return (
        <>
          <div className="side-coil">
            <Coil color={pink} edge={pine} paused={stopped} />
          </div>
          <div className="hero-stat">
            <p>Has fet</p>
            <h1>
              <Counter n={transfers} paused={stopped} />
            </h1>
            <h2>{transfers === 1 ? 'transbordament' : 'transbordaments'}</h2>
            <p>
              {s.knownStages === total
                ? `L’històric registra ${quantity(total - transfers, 'inici de trajecte', 'inicis de trajecte')}.`
                : `Només consta l’etapa en ${s.knownStages} de ${validations(total)}.`}{' '}
              {s.maxStage > 2 && `Has arribat a fer ${s.maxStage} etapes en un sol trajecte.`}
            </p>
          </div>
        </>
      );
  }
}
