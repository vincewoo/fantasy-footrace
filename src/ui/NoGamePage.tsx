import type { ReactNode } from 'react';
import { viewHref } from './route';

const INK = '#1c1a22';
const CREAM = '#fffaf0';
const LILITA = "'Lilita One', sans-serif";
const SILK = "'Silkscreen', monospace";

export interface NoGamePageProps {
  reason: 'bye' | 'out';
  teamName: string;
  subtitle: string;
  headerExtra?: ReactNode;
}

const LINK = {
  fontFamily: SILK,
  fontSize: 11,
  color: INK,
  background: '#ffd23f',
  border: '2px solid ' + INK,
  borderRadius: 8,
  boxShadow: '0 3px 0 ' + INK,
  padding: '7px 12px',
  textDecoration: 'none',
  display: 'inline-block',
} as const;

// A team with nobody to race this week: a playoff bye, or knocked out with no consolation game.
export function NoGamePage({ reason, teamName, subtitle, headerExtra }: NoGamePageProps): JSX.Element {
  const title = reason === 'bye' ? 'Bye week' : 'No game this week';
  const body =
    reason === 'bye'
      ? `${teamName} has a first-round bye and waits for the next round.`
      : `${teamName} has no matchup this week.`;

  return (
    <div data-no-game={reason} style={{ minHeight: '100vh', background: '#efe8d6', color: INK, fontFamily: "'Nunito', sans-serif", padding: '16px 14px 40px' }}>
      <div style={{ maxWidth: 1320, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/logo.svg" width={40} height={46} alt="Gridiron Gang" style={{ display: 'block', flex: 'none', filter: 'drop-shadow(0 3px 0 #1c1a22)' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ fontFamily: LILITA, fontSize: 26, lineHeight: 1, whiteSpace: 'nowrap' }}>{title}</div>
              <div style={{ fontFamily: SILK, fontSize: 11, letterSpacing: '.06em', color: '#5b5566' }}>{subtitle}</div>
            </div>
          </div>
          {headerExtra}
        </div>

        <div style={{ padding: 18, background: CREAM, border: '3px solid ' + INK, borderRadius: 14, boxShadow: '0 4px 0 ' + INK, display: 'flex', flexDirection: 'column', gap: 14, alignItems: 'flex-start' }}>
          <div style={{ fontWeight: 800, fontSize: 16 }}>{body}</div>
          <a href={viewHref({ kind: 'scoreboard' })} style={LINK}>SEE THE SCOREBOARD</a>
        </div>
      </div>
    </div>
  );
}
