import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  HelpCircle,
  Github,
  LockKeyhole,
  Play,
  Upload,
  ArrowLeftRight,
} from 'lucide-react';
import type { useTransportData } from '../hooks/useTransportData';
import { analyzeTransportData } from '../utils/analyzeData';
import { makeDemo } from '../utils/demo';
import type { TransportSummary } from '../types/transport';
import { campaignYear } from '../utils/dates';
import { Brand, Credit } from './Brand';
import { HowTo } from './HowTo';
import { FileUpload } from './FileUpload';
import { Coil } from './Coil';
import { TravelCard } from './TravelCard';
import { ShareButton } from './ShareButton';

type Props = {
  data: ReturnType<typeof useTransportData>;
  launch: (summary: TransportSummary, demo: boolean) => void;
  compare: (demo: boolean) => void;
  choosing: boolean;
};

export function Home({ data, launch, compare, choosing }: Props) {
  const [preparing, setPreparing] = useState(data.files.length > 0);
  const [guide, setGuide] = useState(false);
  const [drag, setDrag] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const main = useRef<HTMLElement>(null);
  const start = useRef<HTMLButtonElement>(null);
  const wasPreparing = useRef(false);
  const year = campaignYear(new Date());
  const select = () => {
    setGuide(false);
    file.current?.click();
  };

  useEffect(() => {
    if (!preparing) {
      if (wasPreparing.current) {
        start.current?.focus({ preventScroll: true });
        window.scrollTo(0, 0);
      }
      return;
    }
    wasPreparing.current = true;
    main.current?.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    function escape(event: KeyboardEvent) {
      if (
        event.key === 'Escape' &&
        !document.querySelector('dialog[open]') &&
        !(event.target instanceof HTMLSelectElement)
      )
        setPreparing(false);
    }
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [preparing]);

  return (
    <div
      className={`home ${preparing ? 'preparing' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (e.dataTransfer.types.includes('Files')) setDrag(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDrag(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setDrag(false);
        if (!e.dataTransfer.files.length) return;
        setGuide(false);
        setPreparing(true);
        data.addFiles(e.dataTransfer.files);
      }}
    >
      <header className="home-header">
        <Brand />
        <div className="tools">
          {preparing ? (
            <button className="help" onClick={() => setPreparing(false)}>
              <ArrowLeft size={20} />
              Torna a l’inici
            </button>
          ) : (
            <button className="help" onClick={() => setPreparing(true)}>
              <HelpCircle size={20} />
              Com funciona?
            </button>
          )}
          <ShareButton />
        </div>
      </header>
      <main className="home-main" ref={main} tabIndex={-1}>
        <div className="cover-art">
          <Coil paused={guide || choosing} />
          <TravelCard paused={guide || drag || choosing} />
          <div className="sticker year" suppressHydrationWarning>
            {preparing && data.years.length > 1 ? (
              <span className="year-count">{data.years.length} anys</span>
            ) : preparing && data.years.length ? (
              data.years[0].year
            ) : (
              year
            )}
          </div>
        </div>
        <div className="home-content">
          {preparing ? (
            data.files.length ? (
              <FileUpload
                data={data}
                select={select}
                guide={() => setGuide(true)}
                start={(rows) => launch(analyzeTransportData(rows), false)}
                compare={() => compare(false)}
              />
            ) : (
              <section className="upload onboarding">
                <h1>Com funciona?</h1>
                <ol className="steps">
                  <li>
                    <p>
                      Per fer el teu Wrapped necessites les dades dels teus viatges. Baixa-les del
                      web de la <strong>T-Mobilitat</strong> i torna aquí.
                    </p>
                    <button
                      className="primary"
                      onClick={() => setGuide(true)}
                      aria-haspopup="dialog"
                    >
                      Baixa les dades
                      <ArrowRight size={21} />
                    </button>
                  </li>
                  <li>
                    <p>
                      Si ja tens les dades, comença per aquí. Pots reviure un any o comparar-ne dos
                      o més.
                    </p>
                    <button className="primary upload-action" onClick={select}>
                      <Upload size={20} />
                      Puja els fitxers
                    </button>
                  </li>
                </ol>
                <button
                  className="demo-comparison text-button"
                  aria-haspopup="dialog"
                  onClick={() => compare(true)}
                >
                  <ArrowLeftRight size={19} /> Compara tres anys d’exemple
                </button>
              </section>
            )
          ) : (
            <section className="intro">
              <h1
                className="headline"
                data-paused={guide || drag}
                aria-label="El teu any en moviment."
              >
                El teu any
                <br />
                en m<span className="stretch-o">o</span>viment.
              </h1>
              <p>
                Descobreix quines parades i quins horaris repeteixes més amb la teva{' '}
                <strong>T-Mobilitat</strong>.
              </p>
              <div className="actions">
                <button ref={start} className="primary" onClick={() => setPreparing(true)}>
                  Començar
                  <ArrowRight size={23} />
                </button>
                <button
                  className="example"
                  onClick={() => launch(makeDemo(year, new Date()), true)}
                >
                  <Play size={18} fill="currentColor" />
                  Mira un exemple
                </button>
              </div>
            </section>
          )}
          <input
            hidden
            ref={file}
            type="file"
            accept=".xls,.xlsx"
            multiple
            onChange={(event) => {
              if (event.target.files?.length) data.addFiles(event.target.files);
              event.target.value = '';
            }}
          />
          <p className="privacy">
            <LockKeyhole size={15} />
            Els fitxers no surten del teu dispositiu.
          </p>
        </div>
        {guide && <HowTo close={() => setGuide(false)} upload={select} />}
      </main>
      <footer>
        <Credit />
        <div className="project-links">
          <span>Projecte no oficial de T-Mobilitat</span>
          <a
            className="github-link"
            href="https://github.com/socenpauriba/t-wrapped"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Consulta el codi a GitHub"
          >
            <Github size={20} />
            <span>
              <span>Consulta el codi</span>
            </span>
          </a>
        </div>
      </footer>
      {drag && (
        <div className="drop">
          <Upload size={48} />
          Deixa anar els fitxers aquí
        </div>
      )}
    </div>
  );
}
