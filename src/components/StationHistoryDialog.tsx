import { useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { number } from '../utils/dates';
import { stationChanges, type Comparison } from '../utils/years';

type Props = { comparison: Comparison; close: () => void };

export function StationHistoryDialog({ comparison, close }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const [filter, setFilter] = useState(0);
  const { years, stations } = comparison;
  const options = [
    {
      title: 'Totes les parades',
      rows: stations,
      description: 'Validacions a cada parada, ordenades pel total de tots els anys.',
    },
  ];
  if (years.every((y) => y.summary.stations.length)) {
    options.push({
      title: 'En comú',
      rows: stations.filter((s) => s.counts.every(Boolean)),
      description: 'Parades amb almenys una validació cada any.',
    });
  }
  for (let i = years.length - 1; i > 0; i--) {
    const changes = stationChanges(comparison, i);
    if (!changes) continue;
    const { previous, current, gained, lost } = changes;
    options.push(
      {
        title: `Noves el ${current}`,
        rows: gained,
        description: `Apareixen el ${current} però no el ${previous}.`,
      },
      {
        title: `Absents el ${current}`,
        rows: lost,
        description: `Apareixen el ${previous} però no el ${current}.`,
      }
    );
  }
  const { rows, description } = options[filter];
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      className="station-history"
      ref={ref}
      aria-labelledby="station-history-title"
      onCancel={close}
      onClick={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div className="guide">
        <button className="round close" aria-label="Tanca les parades" onClick={close}>
          <X size={20} />
        </button>
        <h2 id="station-history-title">Les teves parades</h2>
        <select
          aria-label="Filtra les parades"
          value={filter}
          onChange={(e) => setFilter(Number(e.target.value))}
        >
          {options.map(({ title, rows }, i) => (
            <option key={title} value={i}>
              {title} ({rows.length})
            </option>
          ))}
        </select>
        <p role="status">{description}</p>
        {rows.length ? (
          <>
            <div
              className="history-table"
              key={filter}
              role="region"
              tabIndex={0}
              aria-label="Validacions per parada i any"
            >
              <table>
                <thead>
                  <tr>
                    <th scope="col">Parada</th>
                    {years.map(({ year }) => (
                      <th key={year} scope="col">
                        {year}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map(({ name, counts }) => (
                    <tr key={name}>
                      <th scope="row">{name}</th>
                      {counts.map((count, i) => (
                        <td key={years[i].year}>{count ? number(count) : '–'}</td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p className="history-note">
              {years.length > 3 && (
                <span className="table-tip">Llisca per veure tots els anys. </span>
              )}
              Un guió vol dir que aquell any no consta cap validació en aquesta parada.
            </p>
          </>
        ) : (
          <p>No hi ha parades en aquest grup.</p>
        )}
      </div>
    </dialog>
  );
}
