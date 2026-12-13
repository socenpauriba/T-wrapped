import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react';
import { ArrowLeft, ArrowRight, Pause, Play, Volume2, VolumeX, X } from 'lucide-react';
import type { Wrapped } from '../utils/years';
import { yearRange } from '../utils/dates';
import { useChime } from '../hooks/useChime';
import { usePlayback } from '../hooks/usePlayback';
import { Brand, Love } from './Brand';
import { Community } from './Community';
import { Tunnel } from './Tunnel';
import { Quiz, Scenes } from './Scenes';
import { ComparisonScenes } from './ComparisonScenes';
import {
  chapters,
  names,
  themes,
  questions,
  comparisonChapters,
  isComparisonChapter,
  yearQuestion,
  type Screen,
} from '../utils/chapters';
import { Finale, type PosterOptions } from './Finale';
import '../story.css';
import '../comparison.css';

interface StoryProps {
  wrapped: Wrapped;
  poster: PosterOptions;
  compare?: () => void;
  demo: boolean;
  exit: () => void;
  reset: () => void;
}

function nextLabel(chapter: Screen, next: Screen, isQuestion: boolean) {
  if (chapter === 'tunnel') return 'Salta la introducció';
  if (isQuestion) return 'Mostra la resposta';
  if (next === 'end') return 'Mira el resum';
  if (next === 'community') return 'Qui hi ha al darrere?';
  return 'Següent';
}

export function Story({ wrapped, exit, reset, demo, compare, poster }: StoryProps) {
  const [reduced] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches);
  const comparing = 'years' in wrapped;
  const screens = useMemo(
    () => (comparing ? comparisonChapters(wrapped) : chapters(wrapped)),
    [comparing, wrapped]
  );
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Partial<Record<Screen, boolean>>>({});
  const touch = useRef<{ x: number; y: number }>();
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLElement>(null);
  const chapter = screens[index];
  const community = chapter === 'community';
  const final = chapter === 'end' || community;
  const tunnel = chapter === 'tunnel';
  const question = comparing
    ? chapter === 'quizYear'
      ? yearQuestion(wrapped)
      : undefined
    : questions(wrapped)[chapter];
  const duration = final ? 0 : tunnel ? 4100 : question ? 15000 : comparing ? 14000 : 9500;
  const score = Object.values(answers);
  const go = useCallback(
    (i: number) => setIndex(Math.max(0, Math.min(i, screens.length - 1))),
    [screens.length]
  );
  const next = () => go(index + 1);
  const { stopped, bar, toggle, pause, progress } = usePlayback(index, duration, next, reduced);
  const sound = useChime(index, stopped || final);
  const [surface, text] = themes[chapter];
  const year = comparing
    ? `${wrapped.years.length} anys`
    : yearRange(wrapped.first.date, wrapped.last.date);

  const answer = (value: string) => {
    setAnswers((prev) => ({ ...prev, [screens[index + 1]]: value === question?.answer }));
    next();
  };
  function renderChapter() {
    if (chapter === 'tunnel')
      return (
        <Tunnel
          reduced={reduced}
          paused={stopped}
          progress={progress}
          year={year}
          comparing={comparing}
        />
      );
    if (chapter === 'end' || chapter === 'community')
      return (
        <>
          <Finale
            hidden={community}
            wrapped={wrapped}
            poster={poster}
            score={score}
            demo={demo}
            replay={() => {
              setAnswers({});
              go(0);
            }}
            compare={compare}
            chooseYear={compare && !demo ? exit : undefined}
            reset={reset}
          />
          {community && <Community paused={stopped} />}
        </>
      );
    if (question)
      return (
        <Quiz question={question} answer={answer} period={comparing ? wrapped.period : undefined} />
      );
    if (isComparisonChapter(chapter)) {
      return (
        comparing && (
          <ComparisonScenes
            chapter={chapter}
            comparison={wrapped}
            pause={pause}
            guess={answers[chapter]}
          />
        )
      );
    }
    return (
      !comparing && (
        <Scenes
          chapter={chapter}
          summary={wrapped}
          stopped={stopped}
          pause={pause}
          guess={answers[chapter]}
        />
      )
    );
  }
  useEffect(() => root.current?.focus({ preventScroll: true }), []);
  useEffect(() => {
    // Let keyboard users reach the new actions without tabbing through the progress bar again.
    if (final) frame.current?.focus({ preventScroll: true });
  }, [chapter, final]);
  useEffect(() => {
    function keydown(event: KeyboardEvent) {
      if (
        event.altKey ||
        event.ctrlKey ||
        event.metaKey ||
        (event.target instanceof Element && event.target.closest('dialog'))
      )
        return;
      if (event.key === 'Escape') return exit();
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLSelectElement)
        return;
      if (event.key === 'ArrowRight') go(index + 1);
      else if (event.key === 'ArrowLeft') go(index - 1);
      else if (event.key === ' ' && !final && !(event.target instanceof HTMLButtonElement))
        toggle();
      else return;
      event.preventDefault();
    }
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, [exit, final, go, index, toggle]);

  return (
    <div
      ref={root}
      tabIndex={-1}
      data-stopped={stopped}
      className={`story story-${chapter} ${question ? 'question' : ''} ${comparing ? 'comparing' : ''}`}
      style={{ '--surface': surface, '--text': text } as CSSProperties}
    >
      <nav className="progress" aria-label="Pantalles del resum">
        {screens.map((name, i) => (
          <button
            key={name}
            aria-label={names[name]}
            aria-current={i === index ? 'step' : undefined}
            onClick={() => go(i)}
          >
            <span
              key={i === index ? 'current' : 'other'}
              className={i < index || (final && i === index) ? 'complete' : ''}
              ref={i === index && !final ? bar : null}
            />
          </button>
        ))}
      </nav>
      <header className="story-header">
        <div className="story-caption">
          <Brand />
          <span>{demo ? 'Exemple' : year}</span>
        </div>
        <div className="tools">
          {!final && (
            <>
              {typeof window.AudioContext !== 'undefined' && (
                <button
                  className="round"
                  onClick={sound.toggle}
                  aria-label={sound.enabled ? 'Desactiva el so' : 'Activa el so'}
                >
                  {sound.enabled ? <Volume2 /> : <VolumeX />}
                </button>
              )}
              <button
                className="round"
                aria-label={stopped ? 'Reprèn el relat' : 'Pausa el relat'}
                onClick={toggle}
              >
                {stopped ? (
                  <Play fill="currentColor" size={20} />
                ) : (
                  <Pause fill="currentColor" size={20} />
                )}
              </button>
            </>
          )}
          <button className="round" onClick={exit} aria-label="Tanca el resum">
            <X />
          </button>
        </div>
      </header>
      <main
        ref={frame}
        tabIndex={-1}
        className="frame"
        aria-label={names[chapter]}
        key={final ? 'end' : chapter}
        aria-live="polite"
        aria-atomic="true"
        onTouchStart={(e) => {
          touch.current = undefined;
          if (
            e.touches.length !== 1 ||
            (e.target as Element).closest('dialog,a,button,input,select')
          )
            return;
          touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
        }}
        onTouchEnd={(e) => {
          const start = touch.current;
          if (!start) return;
          const dx = e.changedTouches[0].clientX - start.x;
          const dy = e.changedTouches[0].clientY - start.y;
          if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(index + (dx < 0 ? 1 : -1));
          touch.current = undefined;
        }}
      >
        {renderChapter()}
      </main>
      <div className="story-controls">
        {community ? (
          <>
            <button className="final-back" onClick={() => go(index - 1)}>
              <ArrowLeft size={21} />
              Torna al resum
            </button>
            <span className="made-here">
              Fet amb <Love /> a Catalunya.
            </span>
          </>
        ) : (
          <>
            <div className="back">
              {index > 0 && (
                <button className="round" aria-label="Anterior" onClick={() => go(index - 1)}>
                  <ArrowLeft />
                </button>
              )}
              <span>
                {index + 1} / {screens.length}
              </span>
            </div>
            <button className={final ? 'outline about' : 'forward'} onClick={next}>
              {nextLabel(chapter, screens[index + 1], !!question)}
              <ArrowRight size={20} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
