import type { PlayoffStakes } from '../model/types';

const LCD = '#cdef8a';
const SILK = "'Silkscreen', monospace";

// A team's playoff seed, sized to sit beside its name on the LCD panels.
export function SeedBadge({ seed, size = 10 }: { seed?: number; size?: number }): JSX.Element | null {
  if (seed === undefined) return null;
  return (
    <span
      data-seed={seed}
      style={{ display: 'inline-block', flex: 'none', fontFamily: SILK, fontSize: size, fontWeight: 700, lineHeight: 1, padding: '2px 4px', color: '#253021', background: LCD, borderRadius: 3, whiteSpace: 'nowrap', verticalAlign: 'middle' }}
    >
      {`#${seed}`}
    </span>
  );
}

const STAKES: Record<PlayoffStakes['stakes'], string> = {
  advance: 'WIN OR GO HOME',
  title: 'WINNER TAKES THE TITLE',
  consolation: 'PLAYING FOR PRIDE',
};

// "SEMIFINAL · #1 VS #5 · WIN OR GO HOME": the seeds only when ESPN gave both.
export function roundBannerText(playoff: PlayoffStakes): string {
  const me = playoff.seeds?.me;
  const opp = playoff.seeds?.opp;
  const seeds = me !== undefined && opp !== undefined ? ` · #${me} VS #${opp}` : '';
  return `${playoff.round}${seeds} · ${STAKES[playoff.stakes]}`;
}
