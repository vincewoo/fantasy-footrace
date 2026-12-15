import type { CSSProperties, ReactNode } from 'react';
import type { Bracket, BracketGame, BracketRound, BracketSide } from '../espn/bracket';
import { fmt } from '../model/derive';
import { matchupHref } from './route';
import { Trophy } from './Trophy';

const INK = '#1c1a22';
const CREAM = '#fffaf0';
const GOLD = '#ffd23f';
const WIN_BG = '#fff3b0';
const LCD = '#cdef8a';
const LILITA = "'Lilita One', sans-serif";
const SILK = "'Silkscreen', monospace";

const LCD_PANEL: CSSProperties = {
  backgroundColor: '#253021',
  backgroundImage: 'repeating-linear-gradient(0deg,rgba(0,0,0,.14) 0 1px,transparent 1px 3px)',
  border: '2px solid ' + INK,
  borderRadius: 8,
  color: LCD,
};

const CARD: CSSProperties = {
  background: CREAM,
  border: '3px solid ' + INK,
  borderRadius: 12,
  boxShadow: '0 4px 0 ' + INK,
  overflow: 'hidden',
};

export interface BracketPageProps {
  bracket: Bracket;
  subtitle: string;
  headerExtra?: ReactNode;
}

function Seed({ seed }: { seed?: number }): JSX.Element {
  return (
    <div style={{ flex: 'none', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', background: INK, color: CREAM, borderRadius: 6, fontFamily: SILK, fontSize: 10 }}>
      {seed ?? '-'}
    </div>
  );
}

function SideRow(props: { side: BracketSide; game: BracketGame; top: boolean }): JSX.Element {
  const { side, game, top } = props;
  const lost = game.state === 'final' && game.away !== undefined && !side.won;
  return (
    <div
      data-bracket-side={side.teamId}
      data-won={side.won ? 'true' : undefined}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 10px',
        background: side.won ? WIN_BG : 'transparent',
        borderTop: top ? 'none' : '2px dashed #cfc5ad',
        opacity: lost ? 0.5 : 1,
      }}
    >
      <Seed seed={side.seed} />
      <div style={{ minWidth: 0, flex: 1 }}>
        <div style={{ fontWeight: 800, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', textDecoration: lost ? 'line-through' : 'none' }}>{side.name}</div>
        <div style={{ fontFamily: SILK, fontSize: 9, color: '#5b5566', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{side.owner.toUpperCase()}</div>
      </div>
      {game.away !== undefined && game.state !== 'pre' ? (
        <div style={{ fontFamily: SILK, fontSize: 15, fontWeight: side.won ? 700 : 400 }}>{fmt(side.score)}</div>
      ) : null}
    </div>
  );
}

function GameCard({ game }: { game: BracketGame }): JSX.Element {
  const footer =
    game.away === undefined
      ? null
      : game.state === 'final'
        ? 'FINAL'
        : game.state === 'now'
          ? null
          : 'UP NEXT';
  const coulda = game.coulda;
  const loser = coulda && (game.home.teamId === coulda.teamId ? game.home : game.away);
  const winner = coulda && (game.home.teamId === coulda.teamId ? game.away : game.home);
  // Hindsight stings most when the best lineup on the bench would have beaten the winner.
  const couldaWon = !!(coulda && winner && coulda.value > winner.score);
  return (
    <div data-bracket-game={game.id} style={CARD}>
      <SideRow side={game.home} game={game} top />
      {game.away ? (
        <SideRow side={game.away} game={game} top={false} />
      ) : (
        <div style={{ padding: '8px 10px', borderTop: '2px dashed #cfc5ad', fontFamily: SILK, fontSize: 11, color: '#5b5566' }}>BYE</div>
      )}
      {game.state === 'now' && game.away ? (
        <a
          href={matchupHref(game.home.teamId)}
          style={{ display: 'block', padding: '6px 10px', background: GOLD, borderTop: '2px solid ' + INK, color: INK, textDecoration: 'none', fontFamily: SILK, fontSize: 10 }}
        >
          LIVE · WATCH ▸
        </a>
      ) : coulda && loser ? (
        <div data-bracket-coulda={coulda.teamId} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8, padding: '5px 10px', borderTop: '2px solid ' + INK, background: '#f6d5cc', fontFamily: SILK, fontSize: 9, color: '#8a2a1a', lineHeight: 1.4 }}>
          <div>
            {`FINAL · COULDA BEEN ${fmt(coulda.value)}`}
            <br />
            {`${fmt(Math.max(0, coulda.value - loser.score))} LEFT ON THE BENCH`}
          </div>
          {couldaWon ? (
            <div
              data-coulda-won
              style={{ flex: 'none', transform: 'rotate(-8deg)', border: '2px solid #c23e27', borderRadius: 5, padding: '2px 5px', color: '#c23e27', background: CREAM, fontSize: 10, fontWeight: 700, whiteSpace: 'nowrap' }}
            >
              COULDA WON
            </div>
          ) : null}
        </div>
      ) : footer ? (
        <div style={{ padding: '5px 10px', borderTop: '2px solid ' + INK, background: '#e9e1cc', fontFamily: SILK, fontSize: 9, color: '#5b5566' }}>{footer}</div>
      ) : null}
    </div>
  );
}

function OpenSlot(): JSX.Element {
  return (
    <div data-bracket-open style={{ border: '3px dashed #9d947f', borderRadius: 12, padding: '22px 10px', textAlign: 'center', fontFamily: SILK, fontSize: 11, color: '#7a7262' }}>
      TBD
    </div>
  );
}

function RoundHead({ round, current }: { round: BracketRound; current: boolean }): JSX.Element {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
      <div style={{ fontFamily: LILITA, fontSize: 18, lineHeight: 1 }}>{round.label}</div>
      <div style={{ fontFamily: SILK, fontSize: 9, color: current ? '#c23e27' : '#5b5566', whiteSpace: 'nowrap' }}>
        {`WEEK ${round.weeks.join('-')}${current ? ' · NOW' : ''}`}
      </div>
    </div>
  );
}


// The space between rounds, and the bracket lines drawn across it.
const GAP = 32;
const LINE = '3px solid #9d947f';
const STUB: CSSProperties = { position: 'absolute', top: '50%', width: GAP / 2, marginTop: -1.5, borderTop: LINE };

// One card's share of a round's height, so each card sits level with the middle of the two that feed it.
// Lines leave each card to the right and join its pair; a later round's card takes a line in from the left.
function Slot(props: { index: number; count: number; fromLeft: boolean; children: ReactNode }): JSX.Element {
  const { index, count, fromLeft } = props;
  const partner = index % 2 === 0 ? index + 1 : index - 1;
  return (
    <div data-bracket-slot style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative', padding: '7px 0' }}>
      {fromLeft ? <div style={{ ...STUB, left: -GAP / 2 }} /> : null}
      {props.children}
      <div style={{ ...STUB, right: -GAP / 2 }} />
      {partner < count ? (
        <div
          data-bracket-join
          style={{
            position: 'absolute',
            right: -GAP / 2,
            marginRight: -1.5,
            borderRight: LINE,
            ...(index % 2 === 0 ? { top: '50%', bottom: 0 } : { top: 0, bottom: '50%' }),
          }}
        />
      ) : null}
    </div>
  );
}

// "34%", with the extremes kept honest: a long shot is never 0% and a near-lock is never 100% until it's won.
export function oddsLabel(odds: number): string {
  if (odds >= 1) return '100%';
  if (odds > 0.995) return '>99%';
  if (odds < 0.005) return '<1%';
  return `${Math.round(odds * 100)}%`;
}

function teamsOf(bracket: Bracket): Map<number, BracketSide> {
  const teams = new Map<number, BracketSide>();
  for (const game of bracket.rounds.flatMap(round => round.games)) {
    for (const side of game.away ? [game.home, game.away] : [game.home]) teams.set(side.teamId, side);
  }
  return teams;
}

function TitleOdds({ bracket }: { bracket: Bracket }): JSX.Element | null {
  const odds = bracket.titleOdds;
  if (bracket.champion || !odds || odds.length < 2) return null;
  const teams = teamsOf(bracket);
  const top = odds[0].odds;
  return (
    <div data-title-odds style={{ ...CARD, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ fontFamily: LILITA, fontSize: 20, lineHeight: 1 }}>Title odds</div>
        <div style={{ fontFamily: SILK, fontSize: 9, color: '#5b5566' }}>FROM REGULAR-SEASON SCORING AND ESPN'S LIVE ODDS</div>
      </div>
      {odds.map(({ teamId, odds: p }) => {
        const team = teams.get(teamId);
        return (
          <div key={teamId} data-title-odds-team={teamId} style={{ display: 'grid', gridTemplateColumns: '24px minmax(0,180px) minmax(0,1fr) 44px', gap: 8, alignItems: 'center' }}>
            <Seed seed={team?.seed} />
            <div style={{ fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{team?.name ?? `Team ${teamId}`}</div>
            <div style={{ height: 12, border: '2px solid ' + INK, borderRadius: 3, background: '#e9e1cc', overflow: 'hidden' }}>
              <div style={{ width: `${Math.max(1, p * 100)}%`, height: '100%', background: p === top ? GOLD : '#9d947f' }} />
            </div>
            <div style={{ fontFamily: SILK, fontSize: 12, fontWeight: 700, textAlign: 'right' }}>{oddsLabel(p)}</div>
          </div>
        );
      })}
    </div>
  );
}

function ChampionColumn({ champion, favorite }: { champion?: BracketSide; favorite?: { side: BracketSide; odds: number } }): JSX.Element {
  return (
    <div style={{ flex: '0 0 220px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontFamily: LILITA, fontSize: 18, lineHeight: 1 }}>CHAMPION</div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', position: 'relative' }}>
        <div style={{ ...STUB, left: -GAP / 2 }} />
        <div data-bracket-champion={champion?.teamId} style={{ ...CARD, width: '100%', padding: 14, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, background: champion ? WIN_BG : CREAM, textAlign: 'center' }}>
          <Trophy />
          {champion ? (
            <>
              <div style={{ fontFamily: LILITA, fontSize: 20, lineHeight: 1.1 }}>{champion.name}</div>
              <div style={{ fontFamily: SILK, fontSize: 9, color: '#5b5566' }}>{champion.owner.toUpperCase()}</div>
            </>
          ) : (
            <>
              <div style={{ fontFamily: SILK, fontSize: 10, color: '#5b5566' }}>TO BE CROWNED</div>
              {favorite ? (
                <div data-title-favorite={favorite.side.teamId} style={{ fontFamily: SILK, fontSize: 9, color: INK, lineHeight: 1.4 }}>
                  {`FAVORITE: ${favorite.side.name.toUpperCase()} ${oddsLabel(favorite.odds)}`}
                </div>
              ) : null}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function favoriteOf(bracket: Bracket): { side: BracketSide; odds: number } | undefined {
  const top = bracket.titleOdds?.[0];
  const side = top && teamsOf(bracket).get(top.teamId);
  return top && side && (bracket.titleOdds?.length ?? 0) > 1 ? { side, odds: top.odds } : undefined;
}

function statusOf(bracket: Bracket): string {
  if (bracket.champion) return `CHAMPIONS: ${bracket.champion.name.toUpperCase()}`;
  const current = bracket.rounds.find(r => r.period === bracket.currentPeriod);
  if (current) return `${current.label} · WEEK ${current.weeks.join('-')}`;
  if (bracket.rounds.length && bracket.currentPeriod < bracket.rounds[0].period) return 'REGULAR SEASON';
  return 'PLAYOFFS';
}

export function BracketPage({ bracket, subtitle, headerExtra }: BracketPageProps): JSX.Element {
  const filled = bracket.rounds.some(r => r.games.length > 0);

  return (
    <div data-bracket style={{ minHeight: '100vh', background: '#efe8d6', color: INK, fontFamily: "'Nunito', sans-serif", padding: '16px 14px 40px' }}>
      <div style={{ maxWidth: 1320, margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <img src="/logo.svg" width={40} height={46} alt="Gridiron Gang" style={{ display: 'block', flex: 'none', filter: 'drop-shadow(0 3px 0 #1c1a22)' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
              <div style={{ fontFamily: LILITA, fontSize: 26, lineHeight: 1, whiteSpace: 'nowrap' }}>Playoffs</div>
              <div style={{ fontFamily: SILK, fontSize: 11, letterSpacing: '.06em', color: '#5b5566' }}>{subtitle}</div>
            </div>
          </div>
          {headerExtra}
        </div>

        <div style={{ background: '#d8d0bb', border: '3px solid ' + INK, borderRadius: 14, boxShadow: '0 4px 0 ' + INK, padding: 7 }}>
          <div style={{ ...LCD_PANEL, padding: '10px 12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', fontFamily: SILK, fontSize: 11 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap' }}>
              <div style={{ width: 8, height: 8, background: bracket.champion ? GOLD : LCD }} />
              {statusOf(bracket)}
            </div>
            <div style={{ whiteSpace: 'nowrap' }}>{filled ? 'TAP A LIVE GAME TO WATCH IT' : ''}</div>
          </div>
        </div>

        {!filled ? (
          <div data-bracket-empty style={{ padding: 18, background: CREAM, border: '3px solid ' + INK, borderRadius: 14, fontWeight: 800 }}>
            {bracket.lastRegularWeek !== undefined
              ? `The bracket sets after week ${bracket.lastRegularWeek}.`
              : 'No playoff games yet.'}
          </div>
        ) : (
          <div style={{ display: 'flex', gap: GAP, overflowX: 'auto', paddingBottom: 8, alignItems: 'stretch' }}>
            {bracket.rounds.map((round, r) => {
              const cards = [
                ...round.games.map(game => <GameCard key={game.id} game={game} />),
                ...Array.from({ length: round.open }, (_, i) => <OpenSlot key={`open-${i}`} />),
              ];
              return (
                <div key={round.period} data-bracket-round={round.period} style={{ flex: '0 0 260px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <RoundHead round={round} current={round.period === bracket.currentPeriod} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    {cards.map((card, i) => (
                      <Slot key={card.key} index={i} count={cards.length} fromLeft={r > 0}>
                        {card}
                      </Slot>
                    ))}
                  </div>
                </div>
              );
            })}
            <ChampionColumn champion={bracket.champion} favorite={favoriteOf(bracket)} />
          </div>
        )}

        {filled ? <TitleOdds bracket={bracket} /> : null}

        {bracket.consolation.length ? (
          <div data-bracket-consolation style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ fontFamily: LILITA, fontSize: 20, lineHeight: 1 }}>Consolation</div>
            {bracket.consolation.map(round => (
              <div key={round.period} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <div style={{ fontFamily: SILK, fontSize: 10, color: round.period === bracket.currentPeriod ? '#c23e27' : '#5b5566' }}>
                  {`WEEK ${round.weeks.join('-')}${round.period === bracket.currentPeriod ? ' · NOW' : ''}`}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(260px, 100%), 1fr))', gap: 14 }}>
                  {round.games.map(game => (
                    <GameCard key={game.id} game={game} />
                  ))}
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
}
