import { fetchLeague } from './client';
import type { LeagueInfo } from './load';
import { scheduleOf } from './week';

export type GameState = 'pre' | 'now' | 'final';

export interface BracketSide {
  teamId: number;
  name: string;
  owner: string;
  seed?: number;
  score: number;
  won: boolean;
}

// One playoff matchup; a bye has no away side.
export interface BracketGame {
  id: number;
  period: number;
  tier: string;
  state: GameState;
  home: BracketSide;
  away?: BracketSide;
}

export interface BracketRound {
  period: number;
  weeks: number[];
  label: string;
  games: BracketGame[];
  // Slots ESPN has not filled yet because the round before is still to be played.
  open: number;
}

export interface Bracket {
  currentPeriod: number;
  rounds: BracketRound[];
  consolation: BracketRound[];
  champion?: BracketSide;
  // The last regular-season NFL week, for "the bracket sets after week n" before the playoffs.
  lastRegularWeek?: number;
}

const WINNERS = 'WINNERS_BRACKET';

// The matchup periods after the regular season, from mSettings; empty when ESPN didn't say.
export function playoffPeriodsOf(settings: any): number[] {
  const schedule = settings?.scheduleSettings;
  const regular = Number(schedule?.matchupPeriodCount);
  const periods = Object.keys(schedule?.matchupPeriods ?? {})
    .map(Number)
    .filter(Number.isFinite);
  if (!Number.isFinite(regular) || regular <= 0 || periods.length === 0) return [];
  return periods.filter(p => p > regular).sort((a, b) => a - b);
}

function weeksOf(settings: any, period: number): number[] {
  const weeks = settings?.scheduleSettings?.matchupPeriods?.[String(period)];
  return Array.isArray(weeks) && weeks.length ? weeks.map(Number) : [period];
}

function roundLabel(fromEnd: number, index: number): string {
  if (fromEnd === 0) return 'CHAMPIONSHIP';
  if (fromEnd === 1) return 'SEMIFINALS';
  if (fromEnd === 2) return 'QUARTERFINALS';
  return `ROUND ${index + 1}`;
}

function decided(entry: any): boolean {
  return entry?.winner === 'HOME' || entry?.winner === 'AWAY' || entry?.winner === 'TIE';
}

function seedsOf(info: LeagueInfo): Map<number, number> {
  const seeds = new Map<number, number>();
  for (const team of info.raw?.teams ?? []) {
    const seed = Number(team?.playoffSeed);
    if (Number.isFinite(seed) && seed > 0) seeds.set(team.id, seed);
  }
  return seeds;
}

function bestSeed(game: BracketGame): number {
  return Math.min(game.home.seed ?? 99, game.away?.seed ?? 99);
}

// Seeds in bracket order for a field of `size` (a power of two): 1 v 8, 4 v 5, 2 v 7, 3 v 6 for eight,
// so neighbouring pairs feed the same next-round game. A bye stands in for the missing seed.
export function seedOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) {
    const n = order.length * 2 + 1;
    order = order.flatMap(seed => [seed, n - seed]);
  }
  return order;
}

function sides(game: BracketGame): BracketSide[] {
  return game.away ? [game.home, game.away] : [game.home];
}

// The first round sits in bracket order by seed. Each later round follows where its teams played the round
// before, so the two games that feed a matchup sit next to each other above it.
function inBracketOrder(rounds: BracketGame[][]): BracketGame[][] {
  const ordered: BracketGame[][] = [];
  rounds.forEach((games, index) => {
    let key: (game: BracketGame) => number;
    if (index === 0) {
      const field = games.reduce((n, game) => n + sides(game).length, 0);
      let size = 2;
      while (size < field) size *= 2;
      const slot = new Map(seedOrder(size).map((seed, i) => [seed, i]));
      key = game => Math.min(...sides(game).map(side => (side.seed === undefined ? Infinity : slot.get(side.seed) ?? Infinity)));
    } else {
      const from = new Map<number, number>();
      ordered[index - 1].forEach((game, i) => sides(game).forEach(side => from.set(side.teamId, i)));
      key = game => Math.min(...sides(game).map(side => from.get(side.teamId) ?? Infinity));
    }
    ordered.push(
      [...games].sort((a, b) => {
        const ka = key(a);
        const kb = key(b);
        return ka === kb ? bestSeed(a) - bestSeed(b) || a.id - b.id : ka < kb ? -1 : 1;
      }),
    );
  });
  return ordered;
}

export function buildBracket(info: LeagueInfo, schedule: any[]): Bracket {
  const settings = info.raw?.settings;
  const seeds = seedsOf(info);
  const teams = new Map(info.teams.map(t => [t.id, t]));

  const sideOf = (side: any, entry: any, won: boolean): BracketSide | undefined => {
    const team = teams.get(side?.teamId);
    if (!team) return undefined;
    const raw = decided(entry) ? side.totalPoints : side.totalPointsLive ?? side.totalPoints;
    const score = Number(raw);
    return {
      teamId: team.id,
      name: team.name,
      owner: team.owner,
      ...(seeds.has(team.id) ? { seed: seeds.get(team.id) } : {}),
      score: Number.isFinite(score) ? score : 0,
      won,
    };
  };

  const games: BracketGame[] = [];
  for (const entry of schedule ?? []) {
    const tier = entry?.playoffTierType;
    const period = Number(entry?.matchupPeriodId);
    if (!tier || tier === 'NONE' || !Number.isFinite(period)) continue;
    const home = sideOf(entry.home, entry, entry.winner === 'HOME');
    if (!home) continue;
    const away = entry.away ? sideOf(entry.away, entry, entry.winner === 'AWAY') : undefined;
    const state: GameState =
      decided(entry) || period < info.week ? 'final' : period === info.week ? 'now' : 'pre';
    games.push({ id: entry.id, period, tier, state, home, ...(away ? { away } : {}) });
  }

  const byGame = (a: BracketGame, b: BracketGame) => bestSeed(a) - bestSeed(b) || a.id - b.id;

  const periods = [
    ...new Set([...playoffPeriodsOf(settings), ...games.filter(g => g.tier === WINNERS).map(g => g.period)]),
  ].sort((a, b) => a - b);

  const winners = inBracketOrder(periods.map(period => games.filter(g => g.tier === WINNERS && g.period === period)));

  const rounds: BracketRound[] = [];
  periods.forEach((period, index) => {
    const inRound = winners[index];
    const prev = rounds[index - 1];
    const expected = prev ? Math.ceil((prev.games.length + prev.open) / 2) : 0;
    rounds.push({
      period,
      weeks: weeksOf(settings, period),
      label: roundLabel(periods.length - 1 - index, index),
      games: inRound,
      open: Math.max(0, expected - inRound.length),
    });
  });

  const consolationPeriods = [...new Set(games.filter(g => g.tier !== WINNERS).map(g => g.period))].sort((a, b) => a - b);
  const consolation: BracketRound[] = consolationPeriods.map(period => {
    const weeks = weeksOf(settings, period);
    return {
      period,
      weeks,
      label: 'CONSOLATION',
      games: games.filter(g => g.tier !== WINNERS && g.period === period).sort(byGame),
      open: 0,
    };
  });

  const last = rounds[rounds.length - 1];
  const final = last?.games.length === 1 && last.games[0].state === 'final' ? last.games[0] : undefined;
  const champion = final ? [final.home, final.away].find(side => side?.won) : undefined;

  const firstPlayoff = playoffPeriodsOf(settings)[0];
  const lastRegular = firstPlayoff !== undefined ? weeksOf(settings, firstPlayoff - 1) : undefined;

  return {
    currentPeriod: info.week,
    rounds,
    consolation,
    ...(champion ? { champion } : {}),
    ...(lastRegular ? { lastRegularWeek: lastRegular[lastRegular.length - 1] } : {}),
  };
}

export async function loadBracket(info: LeagueInfo, opts: { fetchImpl?: typeof fetch } = {}): Promise<Bracket> {
  const periods = playoffPeriodsOf(info.raw?.settings);
  const raw = await fetchLeague(['mMatchupScore', 'mLiveScoring'], {
    ...(periods.length ? { filter: { schedule: { filterMatchupPeriodIds: { value: periods } } } } : {}),
    fetchImpl: opts.fetchImpl,
  });
  return buildBracket(info, scheduleOf(raw));
}
