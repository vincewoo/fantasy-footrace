import { expect, it } from 'vitest';
import type { LeagueInfo } from './load';
import { stakesFor } from './stakes';

const periods: Record<string, number[]> = {};
for (let p = 1; p <= 17; p++) periods[String(p)] = [p];

const info = (seeds: Record<number, number>): LeagueInfo => ({
  week: 16,
  name: 'League',
  teams: [],
  raw: {
    settings: { scheduleSettings: { matchupPeriodCount: 14, matchupPeriods: periods } },
    teams: [1, 2, 3, 4].map(id => ({ id, ...(seeds[id] ? { playoffSeed: seeds[id] } : {}) })),
  },
});

const entry = { matchupPeriodId: 16, playoffTierType: 'WINNERS_BRACKET', home: { teamId: 2 }, away: { teamId: 3 } };

it('gives each side its seed, seen from either team', () => {
  const league = info({ 2: 1, 3: 5 });
  expect(stakesFor(league, entry, 2)).toEqual({ round: 'SEMIFINAL', stakes: 'advance', seeds: { me: 1, opp: 5 } });
  expect(stakesFor(league, entry, 3)).toEqual({ round: 'SEMIFINAL', stakes: 'advance', seeds: { me: 5, opp: 1 } });
});

it('keeps the seeds ESPN gave and drops the field when it gave none', () => {
  expect(stakesFor(info({ 3: 5 }), entry, 2)?.seeds).toEqual({ opp: 5 });
  expect(stakesFor(info({}), entry, 2)).toEqual({ round: 'SEMIFINAL', stakes: 'advance' });
});

it('is undefined outside the playoffs', () => {
  expect(stakesFor(info({ 2: 1 }), { ...entry, playoffTierType: 'NONE' }, 2)).toBeUndefined();
});
