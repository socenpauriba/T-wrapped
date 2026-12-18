import { useRef, useState } from 'react';
import { Check, Copy, Share2, X } from 'lucide-react';
import { canShareFiles, shareDataForFiles } from '../utils/share';

type Props = {
  file?: File;
  className?: string;
  disabled?: boolean;
  onFailure?: () => void;
};

const SITE_URL = 'https://t-wrapped.nuvol.cat/';

export function ShareButton({ file, className = '', disabled, onFailure }: Props) {
  const fallback = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [copied, setCopied] = useState(false);
  const [manual, setManual] = useState(false);
  const [sharing, setSharing] = useState(false);

  const shareImage = !!file && canShareFiles([file]);
  const label = shareImage ? 'Comparteix la imatge' : 'Comparteix l’enllaç';

  async function share() {
    if (sharing) return;

    if (shareImage && file) {
      setSharing(true);
      try {
        await navigator.share(
          shareDataForFiles([file], {
            title: 'El meu T-Wrapped',
            // Link inside the text: several targets drop `url` when
            // files are attached, but keep the text with the image.
            text: `El meu any amb la T-Mobilitat: ${SITE_URL}`,
          })
        );
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
        onFailure?.();
        return;
      } finally {
        setSharing(false);
      }
    }

    if (typeof navigator.share === 'function') {
      setSharing(true);
      try {
        await navigator.share({
          url: SITE_URL,
          title: 'T-Wrapped | El teu any amb la T-Mobilitat',
        });
        return;
      } catch (error) {
        if (error instanceof Error && error.name === 'AbortError') return;
      } finally {
        setSharing(false);
      }
    }

    setCopied(false);
    setManual(false);
    fallback.current?.showModal();
    input.current?.select();
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(SITE_URL);
      setCopied(true);
    } catch {
      input.current?.select();
      setManual(true);
    }
  }

  return (
    <>
      <button
        className={`share-button ${className}`}
        aria-label={label}
        disabled={disabled || sharing}
        onClick={share}
      >
        <Share2 size={19} />
        <span>{className && !shareImage ? label : 'Comparteix'}</span>
      </button>
      {!shareImage && (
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
              value={SITE_URL}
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
