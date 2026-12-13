import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowLeftRight, Check, Download, RefreshCw } from 'lucide-react';
import type { Wrapped } from '../utils/years';
import { makePoster, posters } from '../utils/imageExport';
import { quantity, validations, yearRange } from '../utils/dates';
import { ShareButton } from './ShareButton';
import { Credit } from './Brand';

export type PosterOptions = {
  theme: number;
  hide: boolean;
  setTheme: (theme: number) => void;
  setHide: (hide: boolean) => void;
};

type Props = {
  hidden: boolean;
  wrapped: Wrapped;
  poster: PosterOptions;
  demo: boolean;
  score: boolean[];
  replay: () => void;
  chooseYear?: () => void;
  compare?: () => void;
  reset: () => void;
};

export function Finale({
  hidden,
  wrapped,
  poster,
  demo,
  score,
  replay,
  reset,
  chooseYear,
  compare,
}: Props) {
  const { theme, setTheme, hide, setHide } = poster;
  const [error, setError] = useState('');
  const [result, setResult] = useState<{
    url: string;
    file: File;
    canShare: boolean;
    key: string;
  }>();
  const key = `${theme}-${hide}`;
  const privacy = hide ? ', sense els noms de les parades' : '';
  const comparing = 'years' in wrapped;
  const hasNames = comparing
    ? wrapped.stations.length > 0 && wrapped.stations[0].total !== wrapped.stations[1]?.total
    : !!wrapped.stations.length;
  const posterAlt = comparing
    ? `Comparativa de ${wrapped.years.map(({ year, summary }) => `${year} (${validations(summary.total)})`).join(', ')}${privacy}. ${wrapped.period}.`
    : `Resum de ${yearRange(wrapped.first.date, wrapped.last.date)} amb ${validations(wrapped.total)} i ${quantity(wrapped.activeDays, 'dia actiu', 'dies actius')}${privacy}.`;
  useEffect(() => {
    let current = true;
    let url = '';
    setResult(undefined);
    setError('');
    makePoster(wrapped, theme, hide, demo)
      .then((file) => {
        if (!current) return;
        url = URL.createObjectURL(file);
        let canShare = false;
        try {
          canShare = !!navigator.share && !!navigator.canShare?.({ files: [file] });
        } catch {
          canShare = false;
        }
        setResult({ file, url, canShare, key });
      })
      .catch(() => {
        if (current)
          setError('No hem pogut generar la imatge. Torna a provar-ho amb un altre color.');
      });
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [wrapped, theme, hide, demo, key]);

  const ready = result?.key === key;
  return (
    <section className="finale" hidden={hidden}>
      <div className="poster">
        {ready ? (
          <img src={result.url} alt={posterAlt} />
        ) : (
          <span>{error || 'Preparant la imatge…'}</span>
        )}
      </div>
      <div className="customize">
        <h1>{comparing ? 'La comparativa' : demo ? 'Un any de mostra' : 'El teu resum'}</h1>
        {!!score.length && (
          <p className="score">
            Encerts a les preguntes{' '}
            <strong>
              {score.filter(Boolean).length} de {score.length}
            </strong>
          </p>
        )}
        <div className="swatches" role="group" aria-label="Color de la imatge">
          {posters.map((p, i) => (
            <button
              key={p.name}
              aria-label={p.name}
              aria-pressed={i === theme}
              onClick={() => setTheme(i)}
            >
              <span style={{ background: p.bg, color: p.fg }}>
                {theme === i && <Check size={20} />}
              </span>
            </button>
          ))}
        </div>
        {hasNames && (
          <label className="hide-stops">
            <input type="checkbox" checked={hide} onChange={(e) => setHide(e.target.checked)} />
            Amaga els noms de les parades
          </label>
        )}
        <div className="save">
          {ready && result.canShare && (
            <ShareButton
              className="primary"
              file={result.file}
              onFailure={() => {
                setError(
                  'No hem pogut compartir la imatge. Descarrega-la i envia-la des del dispositiu.'
                );
                setResult({ ...result, canShare: false });
              }}
            />
          )}
          {ready ? (
            <a
              className={result.canShare ? 'outline' : 'primary'}
              href={result.url}
              download={result.file.name}
            >
              <Download size={21} />
              Descarrega el PNG
            </a>
          ) : (
            <button disabled className="primary">
              Descarrega el PNG
            </button>
          )}
          {(!ready || !result.canShare) && <ShareButton className="outline" />}
        </div>
        {error && <p role="alert">{error}</p>}
        {compare && (
          <button className="compare-again" aria-haspopup="dialog" onClick={compare}>
            <ArrowLeftRight size={20} />
            {comparing ? 'Canvia els anys' : 'Què ha canviat? Compara els anys'}
          </button>
        )}
        <div className="again">
          <button onClick={replay}>
            <RefreshCw size={17} />
            {comparing ? 'Torna-la a veure' : 'Torna’l a veure'}
          </button>
          <button onClick={chooseYear ?? reset}>
            <ArrowLeft size={17} />
            {chooseYear ? 'Tria un altre any' : demo ? 'Fes el teu' : 'Torna a començar'}
          </button>
        </div>
        <div className="final-credit">
          <Credit />
        </div>
      </div>
    </section>
  );
}
