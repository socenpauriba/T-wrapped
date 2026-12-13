import { Heart } from 'lucide-react';

export function Brand() {
  return (
    <a className="brand" href="./" title="Torna a l’inici i comença de nou">
      T-Wrapped
      <small>per Nuvol.cat</small>
    </a>
  );
}

export function Love() {
  return <Heart size={16} fill="#e33349" color="#e33349" role="img" aria-label="amor" />;
}

export function Credit() {
  return (
    <span>
      Fet amb <Love /> per{' '}
      <a
        href="https://www.linkedin.com/in/pau-riba-queijas/"
        target="_blank"
        rel="noopener noreferrer"
      >
        Pau Riba
      </a>{' '}
      amb el suport de{' '}
      <a href="https://nuvol.cat" target="_blank" rel="noopener noreferrer">
        Nuvol.cat
      </a>
    </span>
  );
}
