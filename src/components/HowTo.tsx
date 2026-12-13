import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, ChevronDown, Upload, X } from 'lucide-react';
import { campaignYear, periods } from '../utils/dates';

export function HowTo({ close, upload }: { close: () => void; upload: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    dialog.showModal();
    return () => dialog.close();
  }, []);
  const now = new Date();
  const current = now.getFullYear();
  const [year, setYear] = useState(campaignYear(now));
  const parts = periods(year, now);
  return (
    <dialog
      ref={ref}
      className="guide-dialog"
      aria-labelledby="how-title"
      onCancel={close}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="guide">
        <button className="round close" aria-label="Tanca les instruccions" onClick={close}>
          <X size={20} />
        </button>
        <h2 id="how-title">Com baixar les dades</h2>
        <ol>
          <li>
            Entra a l’àrea personal de la <span>T-Mobilitat</span> i tria el teu suport, sigui la
            targeta o el mòbil.
          </li>
          <li>
            A <b>Accions</b>, obre <b>Històric de moviments de suport</b>.
          </li>
          <li>
            Tria <b>Validació d’entrada</b> com a tipus d’operació, indica les dates i baixa les
            dades en format <b>Excel</b> (.xls o .xlsx).
          </li>
        </ol>
        <p>
          El web pot anar molt lent. Si tens molts viatges, pot ser que no puguis baixar-los tots de
          cop. Et recomanem dividir l’any en tres parts i baixar un fitxer per període.
        </p>
        <div className="period-heading">
          <label htmlFor="guide-year">Períodes de descàrrega</label>
          <div className="year-select">
            <select
              id="guide-year"
              aria-label="Any de les validacions"
              value={year}
              onChange={(event) => setYear(Number(event.target.value))}
            >
              {Array.from({ length: Math.max(3, current - 2024 + 1) }, (_, i) => current - i).map(
                (y) => (
                  <option key={y}>{y}</option>
                )
              )}
            </select>
            <ChevronDown size={17} />
          </div>
        </div>
        <table className="period-table">
          <thead>
            <tr>
              <th>Fitxer</th>
              <th>Data d’inici</th>
              <th>Data final</th>
            </tr>
          </thead>
          <tbody>
            {parts.map(([from, to], i) => (
              <tr key={from}>
                <th scope="row">Fitxer {i + 1}</th>
                <td>{from}</td>
                <td>{to}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          Per comparar anys, repeteix aquests passos per a cada any. El web de la T-Mobilitat
          s’obrirà en una altra pestanya. Torna aquí i puja els fitxers tots alhora o d’un en un.
        </p>
        <div className="guide-actions">
          <a
            className="primary"
            href="https://t-mobilitat.atm.cat/web/t-mobilitat/area-personal/llistat-de-suports"
            target="_blank"
            rel="noopener noreferrer"
          >
            Ves a la T-Mobilitat <ArrowUpRight size={20} />
          </a>
          <button className="example" onClick={upload}>
            <Upload size={19} />
            Puja els fitxers
          </button>
        </div>
      </div>
    </dialog>
  );
}
