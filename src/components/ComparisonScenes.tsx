import { useState } from 'react';
import { ArrowUpRight, ChevronDown } from 'lucide-react';
import type { ComparisonChapter } from '../utils/chapters';
import type { Comparison } from '../utils/years';
import { number, quantity, two, upperFirst, validations, weekdayNames } from '../utils/dates';
import { StationHistoryDialog } from './StationHistoryDialog';

type Props = {
  comparison: Comparison;
  pause: () => void;
  guess?: boolean;
};

function Period({ comparison }: Pick<Props, 'comparison'>) {
  return <p className="comparison-period">{comparison.period}</p>;
}

function Switches({
  labels,
  selected,
  change,
  title,
}: {
  labels: string[];
  selected: number;
  change: (index: number) => void;
  title: string;
}) {
  return (
    <div className="metric-switch" role="group" aria-label={title}>
      {labels.map((label, i) => (
        <button key={label} aria-pressed={i === selected} onClick={() => change(i)}>
          {label}
        </button>
      ))}
    </div>
  );
}

const metrics = ['Validacions', 'Dies actius', 'Ratxa'];
const titles = ['L’any amb més validacions', 'L’any amb més dies de viatge', 'La ratxa més llarga'];
const amounts = [
  validations,
  (n: number) => quantity(n, 'dia actiu', 'dies actius'),
  (n: number) => (n === 1 ? '1 dia' : `${number(n)} dies seguits`),
];

function YearActivity({ comparison, pause, guess }: Props) {
  const [metric, setMetric] = useState(0);
  const { years, aligned } = comparison;
  const values = years.map(
    ({ summary }) => [summary.total, summary.activeDays, summary.streak.length][metric]
  );
  const best = Math.max(...values);
  const leaders = years.filter((_, i) => values[i] === best);
  const first = years[0].year,
    last = years[years.length - 1].year;
  const difference = values[values.length - 1] - values[0];
  const change =
    metric === 0
      ? validations(Math.abs(difference))
      : quantity(Math.abs(difference), 'dia', 'dies');
  const feedback =
    metric === 0 && guess !== undefined ? (guess ? 'L’has encertada!' : 'La resposta era…') : '';
  return (
    <div className="spread compare-spread">
      <div className="copy" aria-live="polite">
        <p>{feedback || (aligned ? titles[metric] : metrics[metric] + ' segons les dades disponibles')}</p>
        <h1 className={leaders.length === 1 ? 'winning-year' : 'small-title'}>
          {leaders.length === 1 ? leaders[0].year : `${leaders.length} anys empatats`}
        </h1>
        <p>
          {upperFirst(amounts[metric](best))}
          {leaders.length > 1 ? ' en cadascun' : ''}.
        </p>
        {aligned && difference !== 0 && (
          <p className="change-note">
            {metric === 2
              ? `La ratxa del ${last} va durar ${change} ${difference > 0 ? 'més' : 'menys'} que la del ${first}.`
              : `El ${last} hi ha ${change} ${difference > 0 ? 'més' : 'menys'} que el ${first}.`}
          </p>
        )}
      </div>
      <div className="comparison-visual">
        <Switches
          title="Activitat per any"
          labels={metrics}
          selected={metric}
          change={(i) => {
            pause();
            setMetric(i);
          }}
        />
        <ol key={metric} className="year-bars">
          {years.map(({ year, summary }, i) => (
            <li key={year} data-best={values[i] === best}>
              <div className="comparison-label">
                <strong>{year}</strong>
                {metric === 0 && <span>{quantity(summary.activeDays, 'dia', 'dies')}</span>}
                <b>{number(values[i])}</b>
              </div>
              <div className="bar-track" aria-hidden="true">
                <div
                  style={{
                    width: `${(values[i] / best) * 100}%`,
                    animationDelay: `${Math.min(i, 5) * 90}ms`,
                  }}
                />
              </div>
            </li>
          ))}
        </ol>
        <Period comparison={comparison} />
      </div>
    </div>
  );
}

function YearStations({ comparison, pause }: Props) {
  const [show, setShow] = useState(false);
  const { years, stations } = comparison;
  const missing = years.some(({ summary }) => !summary.stations.length);
  const shared = stations.filter((s) => s.counts.every(Boolean)).length;
  return (
    <div className="spread compare-spread">
      <div className="copy">
        <p>{missing ? 'Hem identificat' : 'Cada any has validat a'}</p>
        <h1>{quantity(missing ? stations.length : shared, 'parada', 'parades')}</h1>
        <p>
          {missing
            ? 'Hi ha anys sense cap parada identificada.'
            : `En total, has validat a ${quantity(stations.length, 'parada', 'parades diferents')}.`}
        </p>
        <button
          className="outline explore-stations"
          aria-haspopup="dialog"
          onClick={() => {
            pause();
            setShow(true);
          }}
        >
          Explora els canvis <ArrowUpRight size={20} />
        </button>
      </div>
      <div className="comparison-visual">
        <h2>La parada més freqüent de cada any</h2>
        <ol className="station-track">
          {years.map(({ year, summary }) => {
            const top = summary.stations[0];
            const ties = summary.stations.filter((s) => s.count === top?.count).length;
            return (
              <li key={year}>
                <strong>{year}</strong>
                <div>
                  <b>
                    {!top ? 'Sense dades' : ties > 1 ? `Empat entre ${ties} parades` : top.name}
                  </b>
                  {top && (
                    <span>
                      {validations(top.count)}
                      {ties > 1 ? ' a cadascuna' : ''}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
        <Period comparison={comparison} />
      </div>
      {show && <StationHistoryDialog comparison={comparison} close={() => setShow(false)} />}
    </div>
  );
}

const hourNames = Array.from({ length: 24 }, (_, i) => `${two(i)}–${two((i + 1) % 24)} h`);
const dayNames = weekdayNames.map(upperFirst);
function YearRoutine({ comparison, pause }: Props) {
  const [days, setDays] = useState(false);
  const [chosen, setChosen] = useState(-1);
  const { years } = comparison;
  const labels = days ? dayNames : hourNames;
  const first = years[0].year,
    last = years[years.length - 1].year;
  const rows = years.map(({ year, summary }) => {
    const values = days ? summary.weekdays : summary.hours;
    const max = Math.max(...values);
    const peaks = labels.filter((_, i) => values[i] === max);
    return { year, values, peaks, max };
  });
  const latest = rows[rows.length - 1].peaks;
  const same = rows.every((r) => r.peaks.length === 1 && r.peaks[0] === latest[0]);
  const scale = Math.max(...rows.map((row) => row.max));
  const peakTitle = days ? 'El dia amb més validacions' : 'La teva hora punta';
  const title =
    chosen !== -1
      ? labels[chosen]
      : latest.length === 1
        ? latest[0]
        : `${latest.length} ${days ? 'dies empatats' : 'franges empatades'}`;
  function description() {
    if (chosen !== -1) {
      const difference = rows[rows.length - 1].values[chosen] - rows[0].values[chosen];
      if (!comparison.aligned || !difference) {
        const total = rows.reduce((sum, row) => sum + row.values[chosen], 0);
        return `${validations(total)} entre tots els anys triats.`;
      }
      return `El ${last} hi ha ${validations(Math.abs(difference))} ${difference > 0 ? 'més' : 'menys'} que el ${first}.`;
    }
    if (same)
      return days
        ? 'És el dia amb més validacions cada any.'
        : 'És la franja amb més validacions cada any.';
    const peaks = rows[0].peaks;
    if (peaks.length > 1)
      return `El ${first} hi havia un empat entre ${peaks.length} ${days ? 'dies' : 'franges'}.`;
    return days
      ? `El ${first} validaves més els ${peaks[0].toLowerCase()}.`
      : `El ${first} la teva hora punta era de ${peaks[0].replace('–', ' a ')}.`;
  }
  return (
    <div className="spread compare-spread">
      <div className="copy" aria-live="polite">
        <p>{chosen === -1 ? `${peakTitle} del ${last}` : 'Validacions per any'}</p>
        <h1 className="routine-title">{title}</h1>
        <p>{description()}</p>
      </div>
      <div className="comparison-visual">
        <div className="routine-tools">
          <Switches
            title="Distribució"
            labels={['Hores', 'Dies']}
            selected={Number(days)}
            change={(i) => {
              pause();
              setChosen(-1);
              setDays(!!i);
            }}
          />
          <label className="time-range">
            <select
              aria-label={days ? 'Dia de la setmana' : 'Franja horària'}
              value={chosen}
              onFocus={pause}
              onChange={(e) => {
                pause();
                setChosen(Number(e.target.value));
              }}
            >
              <option value="-1">{days ? 'Dia punta' : 'Hora punta'}</option>
              {labels.map((label, i) => (
                <option key={label} value={i}>
                  {label}
                </option>
              ))}
            </select>
            <ChevronDown size={18} aria-hidden="true" />
          </label>
        </div>
        <ol className="year-rhythms" key={String(days)}>
          {rows.map(({ year, peaks, values, max }) => (
            <li key={year}>
              <div className="comparison-label">
                <strong>{year}</strong>
                <b>
                  {chosen !== -1
                    ? validations(values[chosen])
                    : peaks.length > 2
                      ? `${peaks.length} ${days ? 'dies' : 'franges'}`
                      : peaks.join(' i ')}
                </b>
              </div>
              <div
                className="rhythm"
                aria-hidden="true"
                onClick={(event) => {
                  const { left, width } = event.currentTarget.getBoundingClientRect();
                  const index = Math.floor(((event.clientX - left) / width) * labels.length);
                  if (index >= 0 && index < labels.length) {
                    pause();
                    setChosen(chosen === index ? -1 : index);
                  }
                }}
              >
                {values.map((n, i) => (
                  <div
                    key={i}
                    data-active={chosen === -1 ? n === max : chosen === i}
                    style={{
                      height: `${Math.max((n / scale) * 100, 4)}%`,
                      animationDelay: `${i * 20}ms`,
                    }}
                  />
                ))}
              </div>
            </li>
          ))}
        </ol>
        <div className="rhythm-axis" data-days={days} aria-hidden="true">
          {(days
            ? ['dl', 'dt', 'dc', 'dj', 'dv', 'ds', 'dg']
            : ['00', '04', '08', '12', '16', '20', '24']
          ).map((s) => (
            <span key={s}>{s}</span>
          ))}
        </div>
        <Period comparison={comparison} />
      </div>
    </div>
  );
}

export function ComparisonScenes({ chapter, ...props }: Props & { chapter: ComparisonChapter }) {
  switch (chapter) {
    case 'compareActivity':
      return <YearActivity {...props} />;
    case 'compareStations':
      return <YearStations {...props} />;
    case 'compareRoutine':
      return <YearRoutine {...props} />;
  }
}
