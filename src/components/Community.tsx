import { ArrowUpRight, Instagram } from 'lucide-react';
import nuvolLogo from '../assets/nuvol.svg';
import { instagramHandle, instagramUrl } from '../utils/social';
import { Coil } from './Coil';

export function Community({ paused }: { paused: boolean }) {
  return (
    <section className="community" aria-labelledby="community-title">
      <div className="community-intro">
        <div className="community-art">
          <Coil paused={paused} />
          <div className="sticker nuvol-stamp">
            <img src={nuvolLogo} alt="Nuvol.cat" width="220" height="207" />
          </div>
        </div>
        <h1 id="community-title" aria-label="Les bones idees també ens mouen.">
          Les bones idees <br />
          també ens m<span className="stretch-o">o</span>uen.
        </h1>
        <p>
          T-Mobilitat Wrapped és una iniciativa gratuïta i de codi obert creada per Nuvol.cat, una
          agència que gaudeix fent coses diferents amb la tecnologia.
        </p>
      </div>
      <div className="community-actions">
        <section>
          <h2>T’ha agradat l’experiència?</h2>
          <p>
            Si vols donar suport a iniciatives com aquesta, segueix-nos a Instagram. És una petita
            manera d’ajudar-nos a continuar creant.
          </p>
          <a
            className="primary follow"
            href={instagramUrl}
            title={`@${instagramHandle}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Instagram aria-hidden="true" />
            Segueix-nos a Instagram
          </a>
        </section>
        <section>
          <h2>I si fem alguna cosa així per a la teva empresa?</h2>
          <p>
            A Nuvol.cat combinem creativitat i tecnologia per desenvolupar solucions digitals que
            marquen la diferència.
          </p>
          <a
            className="project-link"
            href="https://nuvol.cat/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Parlem del teu projecte <ArrowUpRight size={21} aria-hidden="true" />
          </a>
        </section>
      </div>
    </section>
  );
}
