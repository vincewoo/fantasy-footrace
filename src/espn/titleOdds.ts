import { erf } from '../model/derive';
import type { Bracket, BracketGame } from './bracket';

// What a team's regular season says about its weekly score: the mean of its finished weeks.
// One spread serves the whole league, since a dozen weeks per team is too few to trust a team's own.
export interface TeamForm {
  mean: Map<number, number>;
  sd: number;
}

// Below this many scored weeks the league spread falls back to a typical fantasy week's.
const MIN_WEEKS = 8;
const FALLBACK_SD = 25;

// Reads each team's finished regular-season scores out of the schedule (ESPN's `totalPoints` once a week is decided).
export function formOf(schedule: any[], regularPeriods: number): TeamForm {
  const scores = new Map<number, number[]>();
  for (const entry of schedule ?? []) {
    const period = Number(entry?.matchupPeriodId);
    if (!Number.isFinite(period) || period > regularPeriods) continue;
    if (entry?.winner !== 'HOME' && entry?.winner !== 'AWAY' && entry?.winner !== 'TIE') continue;
    for (const side of [entry.home, entry.away]) {
      const points = Number(side?.totalPoints);
      if (side?.teamId === undefined || !Number.isFinite(points) || points <= 0) continue;
      scores.set(side.teamId, [...(scores.get(side.teamId) ?? []), points]);
    }
  }

  const mean = new Map<number, number>();
  let squares = 0;
  let weeks = 0;
  for (const [teamId, list] of scores) {
    const m = list.reduce((a, b) => a + b, 0) / list.length;
    mean.set(teamId, m);
    for (const x of list) squares += (x - m) ** 2;
    weeks += list.length - 1;
  }
  const sd = weeks >= MIN_WEEKS ? Math.sqrt(squares / weeks) : FALLBACK_SD;
  return { mean, sd };
}

function phi(z: number): number {
  return 0.5 * (1 + erf(z / Math.SQRT2));
}

// The chance team a outscores team b in a week neither has played yet; even when either is unknown.
export function beats(form: TeamForm | undefined, a: number, b: number): number {
  const ma = form?.mean.get(a);
  const mb = form?.mean.get(b);
  if (ma === undefined || mb === undefined) return 0.5;
  return phi((ma - mb) / (form!.sd * Math.SQRT2));
}

export type Dist = Map<number, number>;

// Who comes out of one game: certain once it's final (a tie splits), ESPN's live chance while it's on,
// the teams' form before it starts.
export function gameDist(game: BracketGame, form: TeamForm | undefined): Dist {
  const home = game.home.teamId;
  if (!game.away) return new Map([[home, 1]]);
  const away = game.away.teamId;
  let p: number;
  if (game.state === 'final') p = game.home.won ? 1 : game.away.won ? 0 : 0.5;
  else if (game.state === 'now' && game.homeWin !== undefined) p = game.homeWin;
  else p = beats(form, home, away);
  return new Map([
    [home, p],
    [away, 1 - p],
  ]);
}

// The winner of a game whose two teams are themselves still uncertain.
export function playOff(a: Dist, b: Dist | undefined, form: TeamForm | undefined): Dist {
  if (!b || b.size === 0) return a;
  if (a.size === 0) return b;
  const out: Dist = new Map();
  for (const [x, px] of a) {
    for (const [y, py] of b) {
      const p = beats(form, x, y);
      out.set(x, (out.get(x) ?? 0) + px * py * p);
      out.set(y, (out.get(y) ?? 0) + px * py * (1 - p));
    }
  }
  return out;
}

export type Odds = { teamId: number; odds: number }[];

export function ranked(dist: Dist): Odds {
  return [...dist]
    .filter(([, odds]) => odds > 0)
    .map(([teamId, odds]) => ({ teamId, odds }))
    .sort((a, b) => b.odds - a.odds || a.teamId - b.teamId);
}

// Who comes out of every bracket slot, round by round: a game ESPN has drawn, or a slot it hasn't filled yet,
// which goes to the winner of the two slots that feed it in the round before. Rows line up with
// `bracket.rounds`, slots with the round's games followed by its open slots.
export function slotOdds(bracket: Bracket, form: TeamForm | undefined): Odds[][] {
  const rows: Odds[][] = [];
  let prev: Dist[] = [];
  for (const round of bracket.rounds) {
    const items = round.games.map(game => gameDist(game, form));
    for (let j = 0; j < round.open; j++) {
      const idx = round.games.length + j;
      items.push(playOff(prev[2 * idx] ?? new Map(), prev[2 * idx + 1], form));
    }
    if (items.length) prev = items;
    rows.push(items.map(ranked));
  }
  return rows;
}

// Each team's chance to win the title: who comes out of the last round's one slot. Highest first.
export function titleOdds(bracket: Bracket, form: TeamForm | undefined): Odds {
  if (bracket.champion) return [{ teamId: bracket.champion.teamId, odds: 1 }];
  const last = slotOdds(bracket, form).filter(row => row.length).pop();
  return last && last.length === 1 ? last[0] : [];
}


// Who loses one game: the mirror of `gameDist`; nobody for a bye.
export function loserDist(game: BracketGame, form: TeamForm | undefined): Dist {
  if (!game.away) return new Map();
  const win = gameDist(game, form);
  return new Map([
    [game.home.teamId, win.get(game.away.teamId) ?? 0],
    [game.away.teamId, win.get(game.home.teamId) ?? 0],
  ]);
}

// The loser of a game whose two teams are themselves still uncertain.
export function loseOff(a: Dist, b: Dist | undefined, form: TeamForm | undefined): Dist {
  if (!b || b.size === 0) return new Map();
  if (a.size === 0) return new Map();
  const out: Dist = new Map();
  for (const [x, px] of a) {
    for (const [y, py] of b) {
      const p = beats(form, x, y);
      out.set(x, (out.get(x) ?? 0) + px * py * (1 - p));
      out.set(y, (out.get(y) ?? 0) + px * py * p);
    }
  }
  return out;
}
