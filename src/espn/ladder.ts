import type { BracketGame, BracketRound } from './bracket';
import { gameDist, loseOff, loserDist, playOff, ranked, type Dist, type Odds, type TeamForm } from './titleOdds';

// ESPN's two placement ladders. The consolation ladder is for the teams that missed the playoffs; the winner's
// consolation ladder takes each title-bracket loser in the week after it goes out.
export const LOSERS = 'LOSERS_CONSOLATION_LADDER';
export const WINNERS_CONSOLATION = 'WINNERS_CONSOLATION_LADDER';

// Where one side of a ladder game comes from: the winner or loser of an earlier ladder game, or a title-bracket loser.
export interface Feed {
  kind: 'W' | 'L';
  from?: string;
  label: string;
}

export interface LadderSlot {
  // ESPN-style game code (GmC1, GmC2, ...), numbered down each round in turn.
  code: string;
  // ESPN's game, once it has drawn one for this slot.
  game?: BracketGame;
  // The two sides' sources; empty for a first-round game.
  feeds: Feed[];
  // Where its winner and loser go next.
  to?: { W?: string; L?: string };
  // Every team that could still play in it.
  teams: number[];
}

export interface LadderRound {
  period: number;
  weeks: number[];
  // ESPN numbers ladder rounds by playoff week, so a ladder that starts a week late starts at ROUND 2.
  number: number;
  slots: LadderSlot[];
}

export interface Ladder {
  tier: string;
  label: string;
  rounds: LadderRound[];
}

interface Seat {
  feed: Feed;
  teams: number[];
}

function sidesOf(game: BracketGame): number[] {
  return game.away ? [game.home.teamId, game.away.teamId] : [game.home.teamId];
}

function pairs(seats: Seat[]): Seat[][] {
  const out: Seat[][] = [];
  for (let i = 0; i < seats.length; i += 2) out.push(seats.slice(i, i + 2));
  return out;
}

// Who can come out of a slot as its winner or its loser: settled once its game is final (a tie keeps both).
function outOf(slot: LadderSlot, kind: 'W' | 'L'): number[] {
  const game = slot.game;
  if (!game?.away || game.state !== 'final' || game.home.won === game.away.won) return slot.teams;
  const winner = game.home.won ? game.home : game.away;
  const loser = game.home.won ? game.away : game.home;
  return [(kind === 'W' ? winner : loser).teamId];
}

// A round's games carry on as ESPN's ladder does: winners of neighbouring games meet, then their losers meet.
function carryOn(prev: LadderSlot[]): Seat[][] {
  const live = prev.filter(slot => (slot.game ? !!slot.game.away : slot.feeds.length === 2));
  const seats = (kind: 'W' | 'L'): Seat[] =>
    live.map(slot => ({ feed: { kind, from: slot.code, label: `${kind === 'W' ? 'WINNER' : 'LOSER'} ${slot.code}` }, teams: outOf(slot, kind) }));
  return [...pairs(seats('W')), ...pairs(seats('L'))];
}

// Each title-bracket slot's possible teams, round by round, slots in the bracket page's order.
function titleTeams(rounds: BracketRound[]): { teams: number[]; twoSided: boolean }[][] {
  const rows: { teams: number[]; twoSided: boolean }[][] = [];
  let prev: { teams: number[]; twoSided: boolean }[] = [];
  for (const round of rounds) {
    const items = round.games.map(game => ({ teams: sidesOf(game), twoSided: !!game.away }));
    for (let j = 0; j < round.open; j++) {
      const idx = round.games.length + j;
      const a = prev[2 * idx]?.teams ?? [];
      const b = prev[2 * idx + 1]?.teams ?? [];
      items.push({ teams: [...a, ...b], twoSided: a.length > 0 && b.length > 0 });
    }
    if (items.length) prev = items;
    rows.push(items);
  }
  return rows;
}

function build(
  tier: string,
  label: string,
  prefix: string,
  rounds: BracketRound[],
  games: BracketGame[],
  entering: (index: number) => Seat[][],
  expected: boolean,
): Ladder | undefined {
  const mine = games.filter(game => game.tier === tier);
  if (!mine.length && !expected) return undefined;
  const enters = rounds.map((_, i) => entering(i));
  const start = rounds.findIndex((round, i) => enters[i].length > 0 || mine.some(game => game.period === round.period));
  if (start < 0) return undefined;

  let count = 0;
  const out: LadderRound[] = [];
  let prev: LadderSlot[] = [];
  for (let i = start; i < rounds.length; i++) {
    const round = rounds[i];
    const drawn = mine.filter(game => game.period === round.period);
    const shape = [...enters[i], ...(prev.length ? carryOn(prev) : [])];
    const slots: Omit<LadderSlot, 'code'>[] = shape.map(seats => ({ feeds: seats.map(s => s.feed), teams: seats.flatMap(s => s.teams) }));
    // Each game ESPN has drawn goes to the slot both its teams could reach; one that fits nowhere still shows.
    for (const game of drawn) {
      const ids = sidesOf(game);
      const slot = slots.find(s => !s.game && ids.every(id => s.teams.includes(id)));
      if (slot) {
        slot.game = game;
        slot.teams = ids;
      } else slots.push({ game, feeds: [], teams: ids });
    }
    const coded: LadderSlot[] = slots.map(slot => ({ ...slot, code: `${prefix}${++count}` }));
    for (const slot of coded) {
      for (const feed of slot.feeds) {
        const source = prev.find(p => p.code === feed.from);
        if (source) source.to = { ...source.to, [feed.kind]: slot.code };
      }
    }
    if (coded.length) {
      out.push({ period: round.period, weeks: round.weeks, number: i + 1, slots: coded });
      prev = coded;
    }
  }
  return out.length ? { tier, label, rounds: out } : undefined;
}

// The ladders as ESPN draws them, with every slot it hasn't filled yet. `rounds` is the title bracket.
export function buildLadders(rounds: BracketRound[], games: BracketGame[]): Ladder[] {
  const title = titleTeams(rounds);
  // A league that plays placement games at all has both ladders, even before ESPN draws the first winner's game.
  const placement = games.some(game => game.tier === LOSERS || game.tier === WINNERS_CONSOLATION);
  const entering = (index: number): Seat[][] => {
    // The title game's loser plays no more, so only rounds before the last send anyone down.
    if (index === 0 || index >= rounds.length) return [];
    const label = rounds[index - 1].label.replace(/S$/, '');
    const seats = title[index - 1]
      .filter(item => item.twoSided)
      .map(item => ({ feed: { kind: 'L' as const, label: `${label} LOSER` }, teams: item.teams }));
    return pairs(seats);
  };
  return [
    build(WINNERS_CONSOLATION, "WINNER'S CONSOLATION LADDER", 'GmP', rounds, games, entering, placement),
    build(LOSERS, 'CONSOLATION LADDER', 'GmC', rounds, games, () => [], false),
  ].filter((ladder): ladder is Ladder => !!ladder);
}

// Each team's chance of landing in the Loser's Lounge: losing the consolation ladder's last bottom game, the one
// for last place. Games ESPN hasn't drawn are run from the teams' form. Highest first; empty without a ladder.
export function loungeOdds(ladders: Ladder[], form: TeamForm | undefined): Odds {
  const ladder = ladders.find(l => l.tier === LOSERS);
  if (!ladder) return [];
  const win = new Map<string, Dist>();
  const lose = new Map<string, Dist>();
  const seat = (feed: Feed): Dist => (feed.from ? (feed.kind === 'W' ? win : lose).get(feed.from) : undefined) ?? new Map();
  for (const round of ladder.rounds) {
    for (const slot of round.slots) {
      if (slot.game) {
        win.set(slot.code, gameDist(slot.game, form));
        lose.set(slot.code, loserDist(slot.game, form));
      } else {
        const [a, b] = slot.feeds.map(seat);
        win.set(slot.code, playOff(a ?? new Map(), b, form));
        lose.set(slot.code, loseOff(a ?? new Map(), b, form));
      }
    }
  }
  const last = ladder.rounds[ladder.rounds.length - 1].slots;
  return ranked(lose.get(last[last.length - 1].code) ?? new Map());
}
