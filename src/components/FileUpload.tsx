import {
  AlertCircle,
  ArrowRight,
  ArrowLeftRight,
  Check,
  File,
  Plus,
  X,
} from 'lucide-react';
import type { useTransportData } from '../hooks/useTransportData';
import type { Validation } from '../types/transport';
import { quantity, shortDate } from '../utils/dates';
import { yearCoverage } from '../utils/years';

type Uploads = ReturnType<typeof useTransportData>;
export function FileUpload({
  data,
  select,
  guide,
  start,
  compare,
}: {
  data: Uploads;
  select: () => void;
  guide: () => void;
  start: (rows: Validation[]) => void;
  compare: () => void;
}) {
  const { files, entries, busy, duplicates, years } = data;
  const failed = files.reduce((total, file) => total + (file.result?.failed ?? 0), 0);
  const invalid = files.reduce((total, file) => total + (file.result?.invalid ?? 0), 0);
  const errors = files.some((f) => f.error);
  const multiple = years.length > 1;
  const list = (
    <ul className="file-list" aria-live="polite">
      {files.map(({ id, name, error, result }) => {
        const dates = result?.entries.map((e) => e.date).sort();
        return (
          <li key={id} className={error ? 'file-error' : ''}>
            {error ? <AlertCircle /> : result ? <Check /> : <File />}
            <div>
              <strong>{name}</strong>
              <span>
                {error ||
                  (dates
                    ? `${shortDate(dates[0])} – ${shortDate(dates[dates.length - 1])}`
                    : 'Llegint el fitxer…')}
              </span>
            </div>
            <button className="round" onClick={() => data.remove(id)} aria-label={`Treu ${name}`}>
              <X size={20} />
            </button>
          </li>
        );
      })}
    </ul>
  );
  return (
    <section className="upload">
      {multiple ? (
        <>
          <h1>Els teus anys</h1>
          <p>Tria quin any vols reviure o compara’n dos o més.</p>
          <div className="annual-list">
            {[...years].reverse().map(({ year, entries: rows }) => (
              <button
                key={year}
                disabled={busy}
                onClick={() => start(rows)}
                aria-label={`Reviu el ${year}, ${yearCoverage(rows)}`}
              >
                <strong>{year}</strong>
                <span>{yearCoverage(rows)}</span>
                <ArrowRight />
              </button>
            ))}
          </div>
          <button
            className="primary compare-start"
            aria-haspopup="dialog"
            onClick={compare}
            disabled={busy}
          >
            <ArrowLeftRight size={20} /> Compara els anys
          </button>
          <details className="file-details" open={errors || busy}>
            <summary>Revisa els fitxers ({files.length})</summary>
            {list}
          </details>
        </>
      ) : (
        <>
          <h1>Els teus viatges</h1>
          <p>
            {years.length
              ? `Pots reviure el ${years[0].year} o afegir dades d’altres anys per comparar-los.`
              : 'Tria els fitxers que has baixat del web de la T-Mobilitat.'}
          </p>
          {list}
        </>
      )}
      <div className="file-actions">
        <button className="text-button" onClick={select}>
          <Plus size={20} />
          Afegeix més fitxers
        </button>
        <button className="text-button" onClick={guide} aria-haspopup="dialog">
          Com els baixo?
        </button>
      </div>
      <div className="notes" role="status">
        {!!duplicates && (
          <p>
            {duplicates === 1
              ? 'Hi ha una entrada repetida. Només la comptarem un cop.'
              : `Hi ha ${duplicates} entrades repetides. Només les comptarem un cop.`}
          </p>
        )}
        {!!failed && (
          <p>Hem descartat {quantity(failed, 'intent marcat', 'intents marcats')} com a error.</p>
        )}
        {!!invalid && (
          <p>Hem omès {quantity(invalid, 'fila', 'files')} amb una data que no hem pogut llegir.</p>
        )}
        {errors && !!entries.length && <p>Només farem servir els fitxers que hem pogut llegir.</p>}
      </div>
      {!multiple && (
        <button
          className="primary"
          onClick={() => start(entries)}
          disabled={busy || !entries.length}
        >
          {busy ? 'Llegint les dades…' : 'Mira el teu Wrapped'} <ArrowRight />
        </button>
      )}
    </section>
  );
}
