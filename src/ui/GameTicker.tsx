import { Fragment, useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { TickerGame } from '../espn/scoreboard';

const INK = '#1c1a22';
const LCD = '#cdef8a';
const SILK = "'Silkscreen', monospace";

const PANEL: CSSProperties = {
  backgroundColor: '#253021',
  backgroundImage: 'repeating-linear-gradient(0deg,rgba(0,0,0,.14) 0 1px,transparent 1px 3px)',
  border: '2px solid ' + INK,
  borderRadius: 8,
  color: LCD,
  fontFamily: SILK,
  fontSize: 10,
  display: 'flex',
  alignItems: 'center',
  gap: 8,
  padding: '5px 8px',
  overflow: 'hidden',
};

const TOGGLE: CSSProperties = {
  fontFamily: SILK,
  fontSize: 10,
  background: LCD,
  color: INK,
  border: '2px solid ' + INK,
  borderRadius: 4,
  padding: '3px 7px',
  cursor: 'pointer',
  flexShrink: 0,
};

const TRACK: CSSProperties = {
  overflowX: 'auto',
  whiteSpace: 'nowrap',
  flex: 1,
  minWidth: 0,
};

const ITEM: CSSProperties = {
  display: 'inline-block',
  whiteSpace: 'pre',
};

const DIVIDER: CSSProperties = {
  display: 'inline-block',
  width: 1,
  height: 10,
  background: '#6f8a5a',
  margin: '0 10px',
  verticalAlign: 'middle',
};

const BOLD: CSSProperties = {
  fontWeight: 'bold',
};

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  );
}

export function tickerStep(
  scrollLeft: number,
  dtMs: number,
  maxScroll: number,
  pxPerSec = 30,
): number {
  if (maxScroll <= 0) return 0;
  const next = scrollLeft + (pxPerSec * dtMs) / 1000;
  return next >= maxScroll ? 0 : next;
}

function TickerItem({ game }: { game: TickerGame }) {
  if (game.state === 'pre') {
    return (
      <div data-ticker-game={game.id} style={ITEM}>
        {`${game.away.abbrev} @ ${game.home.abbrev}  ${game.label}`}
      </div>
    );
  }

  const awayLeads = game.state === 'post' && game.away.score > game.home.score;
  const homeLeads = game.state === 'post' && game.home.score > game.away.score;

  return (
    <div data-ticker-game={game.id} style={ITEM}>
      {`${game.away.abbrev} `}
      <span style={awayLeads ? BOLD : undefined}>{game.away.score}</span>
      {`  ${game.home.abbrev} `}
      <span style={homeLeads ? BOLD : undefined}>{game.home.score}</span>
      {`  ${game.label}`}
    </div>
  );
}

export function GameTicker({ games }: { games: TickerGame[] }): JSX.Element | null {
  const [paused, setPaused] = useState(prefersReducedMotion);
  const trackRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (paused || games.length === 0) return;
    let frame = 0;
    let last: number | null = null;

    const step = (now: number) => {
      const track = trackRef.current;
      if (track) {
        if (last !== null) {
          const maxScroll = track.scrollWidth - track.clientWidth;
          track.scrollLeft = tickerStep(track.scrollLeft, now - last, maxScroll);
        }
        last = now;
      }
      frame = requestAnimationFrame(step);
    };

    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [paused, games.length]);

  if (games.length === 0) return null;

  return (
    <div data-game-ticker style={PANEL}>
      <button
        data-ticker-toggle
        aria-pressed={paused}
        onClick={() => setPaused(value => !value)}
        style={TOGGLE}
      >
        {paused ? 'PLAY' : 'PAUSE'}
      </button>
      <div
        data-ticker-track
        ref={trackRef}
        tabIndex={0}
        onWheel={() => setPaused(true)}
        onTouchStart={() => setPaused(true)}
        onPointerDown={() => setPaused(true)}
        onKeyDown={() => setPaused(true)}
        style={TRACK}
      >
        {games.map((game, index) => (
          <Fragment key={game.id}>
            {index > 0 ? <span aria-hidden="true" style={DIVIDER} /> : null}
            <TickerItem game={game} />
          </Fragment>
        ))}
      </div>
    </div>
  );
}
