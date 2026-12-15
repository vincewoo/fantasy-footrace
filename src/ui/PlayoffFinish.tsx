import type { CSSProperties } from 'react';
import { fmt } from '../model/derive';
import type { PlayoffStakes, Side } from '../model/types';
import { Trophy } from './Trophy';

const INK = '#1c1a22';
const CREAM = '#fffaf0';
const LILITA = "'Lilita One', sans-serif";
const SILK = "'Silkscreen', monospace";
const SIDE_COLOR: Record<Side, string> = { me: '#4a82f0', opp: '#e5583f' };
const CONFETTI = ['#ffd23f', '#4a82f0', '#e5583f', '#b8f06a', '#fffaf0'];

export interface PlayoffFinishProps {
  playoff: PlayoffStakes;
  winner: { side: Side; name: string; total: number };
  loser: { name: string; total: number; coulda?: number };
  compact?: boolean;
}

// The card that lands on the track when a win-or-go-home race ends.
export function PlayoffFinish({ playoff, winner, loser, compact = false }: PlayoffFinishProps): JSX.Element {
  const title = playoff.stakes === 'title';
  const margin = winner.total - loser.total;
  const bench = loser.coulda !== undefined ? Math.max(0, loser.coulda - loser.total) : undefined;
  const couldaWon = loser.coulda !== undefined && loser.coulda > winner.total;

  const confetti = title
    ? Array.from({ length: 28 }, (_, k) => {
        const style: CSSProperties & Record<'--dy', string> = {
          position: 'absolute',
          left: `${(k * 37) % 100}%`,
          top: -10,
          width: 6,
          height: 10,
          background: CONFETTI[k % CONFETTI.length],
          border: '1px solid ' + INK,
          opacity: 0,
          animation: `fall 2.6s linear ${((k * 0.29) % 2.6).toFixed(2)}s infinite`,
          pointerEvents: 'none',
          '--dy': compact ? '200px' : '230px',
        };
        return <div key={k} data-confetti style={style} />;
      })
    : null;

  return (
    <div
      data-playoff-finish={playoff.stakes}
      style={{ position: 'relative', overflow: 'hidden', margin: '4px 0 10px', background: title ? '#fff3b0' : CREAM, border: '3px solid ' + INK, borderLeft: `12px solid ${SIDE_COLOR[winner.side]}`, borderRadius: 12, boxShadow: '0 4px 0 ' + INK, padding: compact ? '12px 12px' : '14px 18px', display: 'flex', alignItems: 'center', gap: compact ? 10 : 18 }}
    >
      {confetti}
      {title ? <Trophy size={compact ? 56 : 84} /> : null}
      <div style={{ position: 'relative', display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
        <div style={{ fontFamily: SILK, fontSize: 10, color: '#5b5566', letterSpacing: '.06em' }}>{`${playoff.round} · FINAL`}</div>
        <div style={{ fontFamily: LILITA, fontSize: compact ? 28 : 40, lineHeight: 1, color: '#ffd23f', WebkitTextStroke: (compact ? 1.5 : 2) + 'px ' + INK, textShadow: '0 4px 0 ' + INK }}>
          {title ? 'CHAMPIONS!' : 'MOVING ON!'}
        </div>
        <div style={{ fontFamily: LILITA, fontSize: compact ? 18 : 22, lineHeight: 1.1 }}>
          {title ? `${winner.name} win the title` : `${winner.name} advance`}
        </div>
        <div data-eliminated style={{ fontFamily: SILK, fontSize: compact ? 10 : 11, color: '#c23e27' }}>
          {`${loser.name.toUpperCase()} ${title ? 'FALL SHORT' : 'ARE ELIMINATED'} BY ${fmt(margin)}`}
        </div>
        {loser.coulda !== undefined && bench !== undefined ? (
          <div data-playoff-coulda style={{ fontFamily: SILK, fontSize: compact ? 9 : 10, color: '#8a2a1a' }}>
            {`COULDA BEEN ${fmt(loser.coulda)} · ${fmt(bench)} LEFT ON THE BENCH${couldaWon ? ' · COULDA WON' : ''}`}
          </div>
        ) : null}
      </div>
    </div>
  );
}
