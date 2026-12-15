import { useState } from 'react';
import type { CSSProperties, KeyboardEvent, ReactNode } from 'react';
import type { Bracket, BracketGame, BracketRound, BracketSide } from '../espn/bracket';
import { LOSERS, type Ladder, type LadderSlot } from '../espn/ladder';
import { titlePath, type PathStep, type TitlePath } from '../espn/titlePath';
import { fmt } from '../model/derive';
import { matchupHref } from './route';
import { Trophy } from './Trophy';

const INK = '#1c1a22';
const CREAM = '#fffaf0';
const GOLD = '#ffd23f';
const WIN_BG = '#fff3b0';
const LCD = '#cdef8a';
// The traced team's colour: its cards, its lines and its row.
const PATH = '#4a82f0';
const PATH_BG = '#d9e6ff';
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
  // A team to trace from the first render (the page otherwise starts with none).
  initialTeam?: number;
  subtitle: string;
  headerExtra?: ReactNode;
}

// Click or Enter/Space on anything that names a team traces that team's path.
type Pick = (teamId: number) => void;

function pickable(teamId: number, onPick?: Pick): Record<string, unknown> {
  if (!onPick) return {};
  return {
    role: 'button',
    tabIndex: 0,
    'data-pick': teamId,
    onClick: () => onPick(teamId),
    onKeyDown: (event: KeyboardEvent) => {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
      onPick(teamId);
    },
  };
}

function Seed({ seed }: { seed?: number }): JSX.Element {
  return (
    <div style={{ flex: 'none', width: 24, height: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', background: INK, color: CREAM, borderRadius: 6, fontFamily: SILK, fontSize: 10 }}>
      {seed ?? '-'}
    </div>
  );
}

function SideRow(props: { side: BracketSide; game: BracketGame; top: boolean; picked?: boolean; onPick?: Pick }): JSX.Element {
  const { side, game, top, picked } = props;
  const lost = game.state === 'final' && game.away !== undefined && !side.won;
  return (
    <div
      data-bracket-side={side.teamId}
      data-won={side.won ? 'true' : undefined}
      data-picked={picked ? 'true' : undefined}
      {...pickable(side.teamId, props.onPick)}
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: 8,
        padding: '8px 10px',
        cursor: props.onPick ? 'pointer' : 'default',
        background: picked ? PATH_BG : side.won ? WIN_BG : 'transparent',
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

// How a card sits against the traced team's path: on it, off it (faded), or no team traced.
type Trace = 'on' | 'off' | undefined;

function traceStyle(trace: Trace): CSSProperties {
  if (trace === 'on') return { boxShadow: `0 4px 0 ${INK}, 0 0 0 4px ${PATH}` };
  if (trace === 'off') return { opacity: 0.35 };
  return {};
}

function GameCard(props: { game: BracketGame; trace?: Trace; pickedId?: number; onPick?: Pick }): JSX.Element {
  const { game, trace, pickedId, onPick } = props;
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
    <div data-bracket-game={game.id} data-on-path={trace === 'on' ? 'true' : undefined} style={{ ...CARD, ...traceStyle(trace) }}>
      <SideRow side={game.home} game={game} top picked={game.home.teamId === pickedId} onPick={onPick} />
      {game.away ? (
        <SideRow side={game.away} game={game} top={false} picked={game.away.teamId === pickedId} onPick={onPick} />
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

function OpenSlot({ trace }: { trace?: Trace }): JSX.Element {
  const on = trace === 'on';
  return (
    <div
      data-bracket-open
      data-on-path={on ? 'true' : undefined}
      style={{
        border: `3px dashed ${on ? PATH : '#9d947f'}`,
        borderRadius: 12,
        padding: '22px 10px',
        textAlign: 'center',
        fontFamily: SILK,
        fontSize: 11,
        color: on ? PATH : '#7a7262',
        background: on ? PATH_BG : 'transparent',
        opacity: trace === 'off' ? 0.35 : 1,
      }}
    >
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
const PATH_LINE = '3px solid ' + PATH;
const STUB: CSSProperties = { position: 'absolute', top: '50%', width: GAP / 2, marginTop: -1.5, borderTop: LINE };
const PATH_STUB: CSSProperties = { ...STUB, borderTop: PATH_LINE, zIndex: 1 };

// One card's share of a round's height, so each card sits level with the middle of the two that feed it.
// Lines leave each card to the right and join its pair; a later round's card takes a line in from the left.
// On the traced team's path, the line it came in on and the line it goes on by are drawn blue.
function Slot(props: { index: number; count: number; fromLeft: boolean; pathIn?: boolean; pathOut?: boolean; children: ReactNode }): JSX.Element {
  const { index, count, fromLeft, pathIn, pathOut } = props;
  const partner = index % 2 === 0 ? index + 1 : index - 1;
  return (
    <div data-bracket-slot style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', position: 'relative', padding: '7px 0' }}>
      {fromLeft ? <div data-path-line={pathIn ? 'in' : undefined} style={{ ...(pathIn ? PATH_STUB : STUB), left: -GAP / 2 }} /> : null}
      {props.children}
      <div data-path-line={pathOut ? 'out' : undefined} style={{ ...(pathOut ? PATH_STUB : STUB), right: -GAP / 2 }} />
      {partner < count ? (
        <div
          data-bracket-join
          style={{
            position: 'absolute',
            right: -GAP / 2,
            marginRight: -1.5,
            borderRight: pathOut ? PATH_LINE : LINE,
            zIndex: pathOut ? 1 : undefined,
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

function OddsPanel(props: {
  title: string;
  note: string;
  odds: { teamId: number; odds: number }[];
  teams: Map<number, BracketSide>;
  top: string;
  attr: string;
  pickedId?: number;
  onPick?: Pick;
}): JSX.Element {
  const { odds, teams, pickedId, onPick } = props;
  const lead = odds[0].odds;
  return (
    <div {...{ [`data-${props.attr}`]: true }} style={{ ...CARD, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap' }}>
        <div style={{ fontFamily: LILITA, fontSize: 20, lineHeight: 1 }}>{props.title}</div>
        <div style={{ fontFamily: SILK, fontSize: 9, color: '#5b5566' }}>{props.note}</div>
      </div>
      {odds.map(({ teamId, odds: p }) => {
        const team = teams.get(teamId);
        return (
          <div
            key={teamId}
            {...{ [`data-${props.attr}-team`]: teamId }}
            data-picked={teamId === pickedId ? 'true' : undefined}
            {...pickable(teamId, onPick)}
            style={{ display: 'grid', gridTemplateColumns: '24px minmax(0,180px) minmax(0,1fr) 44px', gap: 8, alignItems: 'center', cursor: onPick ? 'pointer' : 'default', margin: '0 -6px', padding: '2px 6px', borderRadius: 6, background: teamId === pickedId ? PATH_BG : 'transparent' }}
          >
            <Seed seed={team?.seed} />
            <div style={{ fontWeight: 800, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{team?.name ?? `Team ${teamId}`}</div>
            <div style={{ height: 12, border: '2px solid ' + INK, borderRadius: 3, background: '#e9e1cc', overflow: 'hidden' }}>
              <div style={{ width: `${Math.max(1, p * 100)}%`, height: '100%', background: p === lead ? props.top : '#9d947f' }} />
            </div>
            <div style={{ fontFamily: SILK, fontSize: 12, fontWeight: 700, textAlign: 'right' }}>{oddsLabel(p)}</div>
          </div>
        );
      })}
    </div>
  );
}

function TitleOdds({ bracket, pickedId, onPick }: { bracket: Bracket; pickedId?: number; onPick?: Pick }): JSX.Element | null {
  const odds = bracket.titleOdds;
  if (bracket.champion || !odds || odds.length < 2) return null;
  return (
    <OddsPanel
      title="Title odds"
      note="FROM REGULAR-SEASON SCORING AND ESPN'S LIVE ODDS"
      odds={odds}
      teams={teamsOf(bracket)}
      top={GOLD}
      attr="title-odds"
      pickedId={pickedId}
      onPick={onPick}
    />
  );
}

const LOUNGE = '#8a6fb3';
const LOUNGE_BG = '#e6dcf5';

function ladderTeams(ladders: Ladder[]): Map<number, BracketSide> {
  const teams = new Map<number, BracketSide>();
  for (const slot of ladders.flatMap(l => l.rounds.flatMap(r => r.slots))) {
    if (!slot.game) continue;
    for (const side of slot.game.away ? [slot.game.home, slot.game.away] : [slot.game.home]) teams.set(side.teamId, side);
  }
  return teams;
}

// Who's headed for the Loser's Lounge: the odds while it's open, the team once the last-place game is lost.
function LoungeOdds({ bracket }: { bracket: Bracket }): JSX.Element | null {
  const odds = bracket.loungeOdds;
  if (!odds?.length) return null;
  const teams = ladderTeams(bracket.ladders ?? []);
  if (odds.length === 1 && odds[0].odds >= 1) {
    const team = teams.get(odds[0].teamId);
    return (
      <div data-lounge-team={odds[0].teamId} style={{ ...CARD, padding: '12px 14px', background: LOUNGE_BG, display: 'flex', alignItems: 'center', gap: 10 }}>
        <Seed seed={team?.seed} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div style={{ fontFamily: SILK, fontSize: 10, color: '#5b5566' }}>WELCOME TO THE LOSER'S LOUNGE</div>
          <div style={{ fontFamily: LILITA, fontSize: 20, lineHeight: 1.1 }}>{team?.name ?? `Team ${odds[0].teamId}`}</div>
        </div>
      </div>
    );
  }
  return <OddsPanel title="Loser's Lounge odds" note="WHO LOSES THE LAST-PLACE GAME" odds={odds} teams={teams} top={LOUNGE} attr="lounge-odds" />;
}


function routeText(slot: LadderSlot, lounge: boolean): string {
  if (lounge) return `${slot.code} · LOSER TO THE LOUNGE`;
  const to = [slot.to?.W ? `W TO ${slot.to.W}` : '', slot.to?.L ? `L TO ${slot.to.L}` : ''].filter(Boolean).join(', ');
  return to ? `${slot.code} · ${to}` : slot.code;
}

function TbdCard({ slot }: { slot: LadderSlot }): JSX.Element {
  const rows = slot.feeds.length ? slot.feeds.map(feed => feed.label) : ['TBD', 'TBD'];
  return (
    <div data-ladder-tbd={slot.code} style={{ border: '3px dashed #9d947f', borderRadius: 12, overflow: 'hidden' }}>
      {rows.map((text, i) => (
        <div key={i} style={{ padding: '12px 10px', borderTop: i ? '2px dashed #cfc5ad' : 'none', fontFamily: SILK, fontSize: 10, color: '#7a7262' }}>
          {text}
        </div>
      ))}
    </div>
  );
}

// One ladder as ESPN lays it out: a column per playoff week, games stacked top to bottom, every slot it hasn't
// filled yet showing where its teams come from.
function LadderView({ ladder, periods, current }: { ladder: Ladder; periods: BracketRound[]; current: number }): JSX.Element {
  const last = ladder.rounds[ladder.rounds.length - 1];
  const loungeCode = ladder.tier === LOSERS ? last.slots[last.slots.length - 1]?.code : undefined;
  return (
    <div data-ladder={ladder.tier} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ fontFamily: LILITA, fontSize: 20, lineHeight: 1 }}>{ladder.label}</div>
      <div style={{ display: 'flex', gap: GAP, overflowX: 'auto', paddingBottom: 8 }}>
        {periods.map(period => {
          const round = ladder.rounds.find(r => r.period === period.period);
          const now = period.period === current;
          const tbd = round && !round.slots.some(s => s.game);
          return (
            <div key={period.period} data-ladder-round={round ? period.period : undefined} style={{ flex: '0 0 260px', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ fontFamily: SILK, fontSize: 9, color: now ? '#c23e27' : '#5b5566', whiteSpace: 'nowrap', minHeight: 12, borderBottom: '3px solid ' + INK, paddingBottom: 6 }}>
                {round ? `${tbd ? 'TBD · ' : ''}ROUND ${round.number} · WEEK ${period.weeks.join('-')}${now ? ' · NOW' : ''}` : ''}
              </div>
              {round?.slots.map(slot => {
                const lounge = slot.code === loungeCode;
                return (
                  <div key={slot.code} data-ladder-slot={slot.code} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                    {slot.game ? <GameCard game={slot.game} /> : <TbdCard slot={slot} />}
                    <div style={{ fontFamily: SILK, fontSize: 9, color: lounge ? LOUNGE : slot.game ? '#5b5566' : '#9d947f', fontWeight: lounge ? 700 : 400, paddingLeft: 4 }}>
                      {routeText(slot, lounge)}
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChampionColumn({ champion, favorite, lit }: { champion?: BracketSide; favorite?: { side: BracketSide; odds: number }; lit?: boolean }): JSX.Element {
  return (
    <div style={{ flex: '0 0 220px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ fontFamily: LILITA, fontSize: 18, lineHeight: 1 }}>CHAMPION</div>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', position: 'relative' }}>
        <div data-path-line={lit ? 'in' : undefined} style={{ ...(lit ? PATH_STUB : STUB), left: -GAP / 2 }} />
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

function nameOf(side: BracketSide | undefined, teamId: number): string {
  const name = (side?.name ?? `Team ${teamId}`).toUpperCase();
  return side?.seed !== undefined ? `#${side.seed} ${name}` : name;
}

function score(a: BracketSide, b: BracketSide): string {
  return `${fmt(a.score)}–${fmt(b.score)}`;
}

// One line of the walk: what happened in that round, or who might be waiting there.
export function stepText(step: PathStep, team: BracketSide, teams: Map<number, BracketSide>): string {
  const opp = step.opponent;
  // The team's own side in that round's game, for that round's score.
  const me = step.game?.away?.teamId === team.teamId ? step.game.away : step.game?.home.teamId === team.teamId ? step.game.home : team;
  const win = step.win !== undefined ? ` · WIN ${oddsLabel(step.win)}` : '';
  switch (step.kind) {
    case 'bye':
      return 'FIRST-ROUND BYE';
    case 'won':
      return `BEAT ${nameOf(opp, opp?.teamId ?? 0)} · ${opp ? score(me, opp) : ''}`;
    case 'tied':
      return `TIED ${nameOf(opp, opp?.teamId ?? 0)} · ${opp ? score(me, opp) : ''}`;
    case 'lost': {
      const coulda = step.game?.coulda;
      const bench = coulda && coulda.teamId === team.teamId ? ` · COULDA BEEN ${fmt(coulda.value)}` : '';
      return `LOST TO ${nameOf(opp, opp?.teamId ?? 0)} · ${opp ? score(me, opp) : ''}${bench}`;
    }
    case 'now':
      return `PLAYING ${nameOf(opp, opp?.teamId ?? 0)} · ${opp ? score(me, opp) : ''}${win}`;
    case 'next':
      return `VS ${nameOf(opp, opp?.teamId ?? 0)}${win}`;
    case 'ahead': {
      const rivals = (step.rivals ?? []).slice(0, 3);
      if (!rivals.length) return `NO OPPONENT YET${win}`;
      const names = rivals.map(r => `${nameOf(teams.get(r.teamId), r.teamId)} (${oddsLabel(r.odds)})`).join(' OR ');
      const more = (step.rivals ?? []).length > rivals.length ? ' …' : '';
      return `VS ${names}${more}${win}`;
    }
  }
}

const STEP_MARK: Record<PathStep['kind'], { label: string; bg: string; fg: string }> = {
  won: { label: 'W', bg: GOLD, fg: INK },
  bye: { label: 'BYE', bg: '#e9e1cc', fg: INK },
  lost: { label: 'L', bg: '#c23e27', fg: CREAM },
  tied: { label: 'T', bg: '#e9e1cc', fg: INK },
  now: { label: 'LIVE', bg: '#c23e27', fg: CREAM },
  next: { label: 'NEXT', bg: PATH, fg: CREAM },
  ahead: { label: '?', bg: PATH_BG, fg: PATH },
};

function TitlePathPanel(props: { bracket: Bracket; path: TitlePath; onClear: () => void }): JSX.Element {
  const { bracket, path, onClear } = props;
  const teams = teamsOf(bracket);
  const champ = bracket.champion?.teamId === path.team.teamId;
  const odds = bracket.titleOdds?.find(o => o.teamId === path.team.teamId)?.odds;
  const verdict = champ ? 'CHAMPIONS' : !path.alive ? 'ELIMINATED' : bracket.titleOdds ? `TITLE ${oddsLabel(odds ?? 0)}` : '';
  return (
    <div data-title-path={path.team.teamId} style={{ ...CARD, borderColor: PATH, boxShadow: '0 4px 0 ' + PATH, padding: '12px 14px', display: 'flex', flexDirection: 'column', gap: 10 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
        <Seed seed={path.team.seed} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div style={{ fontFamily: LILITA, fontSize: 20, lineHeight: 1.1 }}>{`${path.team.name}: path to the title`}</div>
          <div style={{ fontFamily: SILK, fontSize: 9, color: '#5b5566' }}>{path.team.owner.toUpperCase()}</div>
        </div>
        {verdict ? (
          <div data-title-path-verdict style={{ fontFamily: SILK, fontSize: 12, fontWeight: 700, color: !path.alive ? '#c23e27' : INK, whiteSpace: 'nowrap' }}>{verdict}</div>
        ) : null}
        <button
          type="button"
          data-title-path-clear
          onClick={onClear}
          style={{ fontFamily: SILK, fontSize: 10, padding: '5px 9px', background: CREAM, color: INK, border: '2px solid ' + INK, borderRadius: 6, cursor: 'pointer' }}
        >
          CLEAR
        </button>
      </div>
      {path.steps.map(step => {
        const mark = STEP_MARK[step.kind];
        return (
          <div key={step.round.period} data-title-path-step={step.kind} style={{ display: 'grid', gridTemplateColumns: '120px 44px minmax(0,1fr)', gap: 10, alignItems: 'center' }}>
            <div style={{ fontFamily: LILITA, fontSize: 14, lineHeight: 1 }}>{step.round.label}</div>
            <div style={{ fontFamily: SILK, fontSize: 9, textAlign: 'center', padding: '3px 0', borderRadius: 4, border: '2px solid ' + INK, background: mark.bg, color: mark.fg }}>{mark.label}</div>
            <div style={{ fontFamily: SILK, fontSize: 10, lineHeight: 1.4, color: step.kind === 'lost' ? '#8a2a1a' : INK }}>{stepText(step, path.team, teams)}</div>
          </div>
        );
      })}
      {path.alive && !champ && path.steps.length && path.steps[path.steps.length - 1].roundIndex === bracket.rounds.length - 1 ? (
        <div style={{ fontFamily: SILK, fontSize: 9, color: '#5b5566' }}>WIN THAT AND THE TROPHY IS YOURS.</div>
      ) : null}
    </div>
  );
}

function statusOf(bracket: Bracket): string {
  if (bracket.champion) return `CHAMPIONS: ${bracket.champion.name.toUpperCase()}`;
  const current = bracket.rounds.find(r => r.period === bracket.currentPeriod);
  if (current) return `${current.label} · WEEK ${current.weeks.join('-')}`;
  if (bracket.rounds.length && bracket.currentPeriod < bracket.rounds[0].period) return 'REGULAR SEASON';
  return 'PLAYOFFS';
}

export function BracketPage({ bracket, subtitle, headerExtra, initialTeam }: BracketPageProps): JSX.Element {
  const filled = bracket.rounds.some(r => r.games.length > 0);
  const [picked, setPicked] = useState<number | undefined>(initialTeam);
  const pick: Pick = teamId => setPicked(current => (current === teamId ? undefined : teamId));
  // A team that's dropped out of the bracket (a refresh, a new season) just clears the trace.
  const path = picked !== undefined ? titlePath(bracket, picked) : null;
  const pathSlot = new Map<number, number>();
  for (const step of path?.steps ?? []) pathSlot.set(step.roundIndex, step.slot);
  const lastStep = path?.steps[path.steps.length - 1];
  const continues = (r: number): boolean => pathSlot.has(r + 1) || (!!path?.alive && r === bracket.rounds.length - 1 && lastStep?.roundIndex === r);
  const traceOf = (r: number, i: number): Trace => (!path ? undefined : pathSlot.get(r) === i ? 'on' : 'off');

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
            <div style={{ whiteSpace: 'nowrap' }}>{filled ? 'TAP A TEAM TO TRACE ITS PATH' : ''}</div>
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
                ...round.games.map((game, i) => (
                  <GameCard key={game.id} game={game} trace={traceOf(r, i)} pickedId={path ? picked : undefined} onPick={pick} />
                )),
                ...Array.from({ length: round.open }, (_, j) => <OpenSlot key={`open-${j}`} trace={traceOf(r, round.games.length + j)} />),
              ];
              return (
                <div key={round.period} data-bracket-round={round.period} style={{ flex: '0 0 260px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                  <RoundHead round={round} current={round.period === bracket.currentPeriod} />
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    {cards.map((card, i) => (
                      <Slot
                        key={card.key}
                        index={i}
                        count={cards.length}
                        fromLeft={r > 0}
                        pathIn={pathSlot.get(r) === i && pathSlot.has(r - 1)}
                        pathOut={pathSlot.get(r) === i && continues(r)}
                      >
                        {card}
                      </Slot>
                    ))}
                  </div>
                </div>
              );
            })}
            <ChampionColumn champion={bracket.champion} favorite={favoriteOf(bracket)} lit={!!lastStep && continues(lastStep.roundIndex) && lastStep.roundIndex === bracket.rounds.length - 1} />
          </div>
        )}

        {path ? <TitlePathPanel bracket={bracket} path={path} onClear={() => setPicked(undefined)} /> : null}

        {filled ? <TitleOdds bracket={bracket} pickedId={path ? picked : undefined} onPick={pick} /> : null}

        {bracket.ladders?.length ? (
          <div data-bracket-consolation style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
            <LoungeOdds bracket={bracket} />
            {bracket.ladders.map(ladder => (
              <LadderView key={ladder.tier} ladder={ladder} periods={bracket.rounds} current={bracket.currentPeriod} />
            ))}
          </div>
        ) : bracket.consolation.length ? (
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
