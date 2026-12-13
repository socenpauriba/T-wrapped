import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, X } from 'lucide-react';
import {
  compareYears,
  sharedPeriod,
  yearCoverage,
  type Comparison,
  type YearData,
} from '../utils/years';
import { shortDate } from '../utils/dates';

type Props = {
  years: YearData[];
  previous?: Comparison;
  demo: boolean;
  close: () => void;
  start: (comparison: Comparison) => void;
};

export function YearPicker({ years, previous, demo, close, start }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [now] = useState(() => new Date());
  const [selected, setSelected] = useState(() =>
    (previous?.years ?? years).map(({ year }) => year)
  );
  const [all, setAll] = useState(previous?.aligned === false);
  const selection = useMemo(
    () => years.filter(({ year }) => selected.includes(year)),
    [years, selected]
  );
  const period = useMemo(() => sharedPeriod(selection, now), [selection, now]);
  const match = period.months.length > 0 && !(all && period.excluded);
  const ready = selection.length >= 2;

  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="guide-dialog year-picker"
      ref={ref}
      aria-labelledby="years-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="guide">
        <button className="round close" aria-label="Tanca la selecció" onClick={close}>
          <X size={20} />
        </button>
        <h2 id="years-title">{demo ? 'Comparativa d’exemple' : 'Tria els anys'}</h2>
        <p>
          {demo
            ? 'Prova el Wrapped amb dades fictícies de tres anys.'
            : 'Tria dos anys o més per veure com han canviat els teus viatges.'}
        </p>
        <div className="check-years">
          {years.map(({ year, entries }) => (
            <label key={year}>
              <input
                type="checkbox"
                aria-label={String(year)}
                checked={selected.includes(year)}
                onChange={(e) => {
                  setSelected(
                    e.target.checked ? [...selected, year] : selected.filter((y) => y !== year)
                  );
                  setAll(false);
                }}
              />
              <strong>{year}</strong>
              <span>
                {yearCoverage(entries)}
                <small>
                  {shortDate(entries[0].date)} – {shortDate(entries[entries.length - 1].date)}
                </small>
              </span>
            </label>
          ))}
        </div>
        <div className="period-summary" role="status">
          {!ready ? (
            <p>Selecciona almenys dos anys.</p>
          ) : match ? (
            <>
              <h3>{period.label}</h3>
              <p>
                Comparem els mesos en què has validat cada any. Les dades no indiquen si hi ha
                el mes sencer.
              </p>
            </>
          ) : (
            <>
              <h3>
                {period.months.length ? 'Totes les dades disponibles' : 'No hi ha mesos en comú'}
              </h3>
              <p>Compararem totes les validacions, encara que els períodes siguin diferents.</p>
            </>
          )}
        </div>
        {ready && period.excluded && !!period.months.length && (
          <label className="all-months">
            <input type="checkbox" checked={all} onChange={(e) => setAll(e.target.checked)} />
            Inclou totes les validacions
          </label>
        )}
        <button
          className="primary"
          disabled={!ready}
          onClick={() => start(compareYears(selection, match ? period : null))}
        >
          {ready ? `Compara ${selection.length} anys` : 'Compara els anys'} <ArrowRight size={20} />
        </button>
      </div>
    </dialog>
  );
}
