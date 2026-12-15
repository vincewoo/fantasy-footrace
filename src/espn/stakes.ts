import type { PlayoffStakes, Side } from '../model/types';
import type { LeagueInfo } from './load';

export const WINNERS = 'WINNERS_BRACKET';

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

export function roundLabel(fromEnd: number, index: number): string {
  if (fromEnd === 0) return 'CHAMPIONSHIP';
  if (fromEnd === 1) return 'SEMIFINALS';
  if (fromEnd === 2) return 'QUARTERFINALS';
  return `ROUND ${index + 1}`;
}

export function seedsOf(info: LeagueInfo): Map<number, number> {
  const seeds = new Map<number, number>();
  for (const team of info.raw?.teams ?? []) {
    const seed = Number(team?.playoffSeed);
    if (Number.isFinite(seed) && seed > 0) seeds.set(team.id, seed);
  }
  return seeds;
}

// What a schedule entry puts on the line: nothing in the regular season, a place in the next round in the
// title bracket, the title itself in its last round, pride everywhere else.
export function playoffOf(entry: any, settings: any): PlayoffStakes | undefined {
  const tier = entry?.playoffTierType;
  if (!tier || tier === 'NONE') return undefined;
  if (tier !== WINNERS) return { round: 'CONSOLATION', stakes: 'consolation' };
  const periods = playoffPeriodsOf(settings);
  const period = Number(entry?.matchupPeriodId);
  const index = periods.indexOf(period);
  if (index < 0) return { round: 'PLAYOFFS', stakes: 'advance' };
  const fromEnd = periods.length - 1 - index;
  const round = roundLabel(fromEnd, index).replace(/S$/, '');
  return { round, stakes: fromEnd === 0 ? 'title' : 'advance' };
}

// The stakes of the matchup myTeamId plays in, with each side's playoff seed where ESPN gives one.
export function stakesFor(info: LeagueInfo, entry: any, myTeamId: number): PlayoffStakes | undefined {
  const stakes = playoffOf(entry, info.raw?.settings);
  if (!stakes) return undefined;
  const seeds = seedsOf(info);
  const oppId = entry?.home?.teamId === myTeamId ? entry?.away?.teamId : entry?.home?.teamId;
  const found: Partial<Record<Side, number>> = {};
  if (seeds.has(myTeamId)) found.me = seeds.get(myTeamId);
  if (seeds.has(oppId)) found.opp = seeds.get(oppId);
  return Object.keys(found).length ? { ...stakes, seeds: found } : stakes;
}
