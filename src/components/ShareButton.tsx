import { useRef, useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';

type Props = {
  file?: File;
  className?: string;
  disabled?: boolean;
  onFailure?: () => void;
};

export function ShareButton({ file, className = '', disabled, onFailure }: Props) {
  const fallback = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const url = 'https://t-wrapped.nuvol.cat/';

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share(
          file
            ? { files: [file], title: 'El meu T-Wrapped' }
            : { url, title: 'T-Wrapped | El teu any amb la T-Mobilitat' }
        );
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      }
    }
    if (file) return onFailure?.();
    setCopied(false);
    setManual(false);
    fallback.current?.showModal();
    input.current?.select();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
    } catch {
      input.current?.select();
      setManual(true);
    }
  }

  const label = file ? 'Comparteix la imatge' : 'Comparteix l’enllaç';
  return (
    <>
      <button
        className={`share-button ${className}`}
        aria-label={label}
        disabled={disabled}
        onClick={share}
      >
        <Share2 size={19} />
        <span>{className && !file ? label : 'Comparteix'}</span>
      </button>
      {!file && (
        <dialog
          className="share-dialog"
          ref={fallback}
          aria-labelledby="share-title"
          onClick={(event) => {
            if (event.target === event.currentTarget) fallback.current?.close();
          }}
        >
          <div>
            <button
              className="round close"
              aria-label="Tanca"
              onClick={() => fallback.current?.close()}
            >
              <X size={20} />
            </button>
            <h2 id="share-title">Comparteix T-Wrapped</h2>
            <p>Envia aquest enllaç perquè cadascú pugui fer el seu resum.</p>
            <input
              ref={input}
              aria-label="Enllaç a T-Wrapped"
              value={url}
              readOnly
              onClick={(event) => event.currentTarget.select()}
            />
            <button className="primary" onClick={copy} aria-live="polite">
              {copied ? (
                <>
                  <Check size={18} />
                  Enllaç copiat
                </>
              ) : (
                <>
                  <Copy size={18} />
                  Copia l’enllaç
                </>
              )}
            </button>
            {manual && <p role="status">Copia l’enllaç seleccionat amb el menú del dispositiu.</p>}
          </div>
        </dialog>
      )}
    </>
  );
}
