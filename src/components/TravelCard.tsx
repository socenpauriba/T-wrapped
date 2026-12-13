import { Instagram, ArrowUpRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import cardFront from '../assets/t-wrapped-card.svg';
import { instagramHandle, instagramUrl } from '../utils/social';

export function TravelCard({ paused }: { paused: boolean }) {
  const card = useRef<HTMLDivElement>(null);
  const [flipped, setFlipped] = useState(false);
  useEffect(() => {
    const node = card.current!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0,
      x = 0,
      y = 0,
      targetX = 0,
      targetY = 0;
    function render() {
      frame = 0;
      x += (targetX - x) * 0.135;
      y += (targetY - y) * 0.135;
      node.style.transform = `perspective(88cqw) translate3d(${x * 2.15}cqw,${y * 1.6}cqw,0) rotateX(${-y * 18}deg) rotateY(${x * 24}deg) rotateZ(${-13 + x * 4}deg)`;
      node.style.setProperty('--shine-x', `${50 + x * 67}%`);
      node.style.setProperty('--shine-y', `${50 + y * 68}%`);
      node.style.setProperty('--shine', String(Math.min(0.43, Math.hypot(x, y) * 0.4)));
      if (Math.abs(x - targetX) + Math.abs(y - targetY) > 0.0005)
        frame = requestAnimationFrame(render);
    }
    function aim(dx: number, dy: number) {
      targetX = dx;
      targetY = dy;
      if (!frame) frame = requestAnimationFrame(render);
    }
    function onMove(event: PointerEvent) {
      if (event.pointerType === 'touch' || reduced.matches || paused) return;
      aim(
        (event.clientX / window.innerWidth) * 2 - 1,
        (event.clientY / window.innerHeight) * 2 - 1
      );
    }
    const rest = () => aim(0, 0);
    function reset() {
      cancelAnimationFrame(frame);
      frame = 0;
      x = y = targetX = targetY = 0;
      node.style.removeProperty('transform');
      node.style.removeProperty('--shine');
    }
    window.addEventListener('pointermove', onMove);
    document.documentElement.addEventListener('pointerleave', rest);
    window.addEventListener('blur', rest);
    reduced.addEventListener('change', reset);
    return () => {
      window.removeEventListener('pointermove', onMove);
      document.documentElement.removeEventListener('pointerleave', rest);
      window.removeEventListener('blur', rest);
      reduced.removeEventListener('change', reset);
      reset();
    };
  }, [paused]);
  return (
    <div ref={card} className="travel-card" data-paused={paused} data-flipped={flipped}>
      <span className="card-rotation">
        <span className="card-face card-front" aria-hidden={flipped}>
          <img src={cardFront} alt="" draggable="false" width={600} height={378} />
        </span>
        <span className="card-face card-back" aria-hidden={!flipped}>
          <Instagram className="insta-mark" aria-hidden="true" />
          <span className="social-copy">
            Si has arribat fins aquí,
            <br />
            segueix-nos a Instagram
          </span>
        </span>
      </span>
      <button
        className="flip"
        type="button"
        aria-label={flipped ? 'Torna a girar la targeta' : 'Gira la targeta T-Wrapped'}
        aria-pressed={flipped}
        onClick={() => setFlipped((v) => !v)}
      />
      {flipped && (
        <a className="instagram" href={instagramUrl} target="_blank" rel="noopener noreferrer">
          @{instagramHandle} <ArrowUpRight aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
