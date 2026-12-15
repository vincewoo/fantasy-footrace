import { describe, expect, it } from 'vitest';
import { buildBracket, loadBracket } from './bracket';
import type { LeagueInfo } from './load';
import { beats, formOf, titleOdds, type TeamForm } from './titleOdds';

const periods: Record<string, number[]> = {};
for (let p = 1; p <= 17; p++) periods[String(p)] = [p];
const settings = { scheduleSettings: { matchupPeriodCount: 14, matchupPeriods: periods } };
const teams = [1, 2, 3, 4, 5, 6].map(id => ({ id, name: `Team ${id}`, owner: `owner${id}` }));
const infoAt = (week: number): LeagueInfo => ({
  week,
  name: 'League',
  teams,
  raw: { settings, teams: teams.map(t => ({ id: t.id, playoffSeed: t.id })) },
});

const side = (teamId: number, totalPoints = 0, extra: Record<string, unknown> = {}) => ({ teamId, totalPoints, ...extra });
const W = 'WINNERS_BRACKET';
// Seeds 1 and 2 on byes; 4 v 5 and 3 v 6 this week.
const quarters = (extra: Record<number, Record<string, unknown>> = {}) => [
  { id: 100, matchupPeriodId: 15, playoffTierType: W, winner: 'UNDECIDED', home: side(1) },
  { id: 101, matchupPeriodId: 15, playoffTierType: W, winner: 'UNDECIDED', home: side(4, 0, extra[4]), away: side(5, 0, extra[5]) },
  { id: 103, matchupPeriodId: 15, playoffTierType: W, winner: 'UNDECIDED', home: side(2) },
  { id: 102, matchupPeriodId: 15, playoffTierType: W, winner: 'UNDECIDED', home: side(3, 0, extra[3]), away: side(6, 0, extra[6]) },
];

const oddsOf = (list: { teamId: number; odds: number }[]) => Object.fromEntries(list.map(x => [x.teamId, Number(x.odds.toFixed(4))]));

describe('formOf', () => {
  const week = (period: number, a: number, pa: number, b: number, pb: number, winner = 'HOME') => ({
    matchupPeriodId: period,
    winner,
    home: side(a, pa),
    away: side(b, pb),
  });

  it('averages each team’s decided regular-season weeks and pools one spread', () => {
    const schedule = [
      week(1, 1, 120, 2, 100),
      week(2, 1, 140, 2, 80),
      week(3, 1, 0, 2, 0, 'UNDECIDED'),
      week(15, 1, 200, 2, 10),
    ];
    const form = formOf(schedule, 14);

    expect(form.mean.get(1)).toBe(130);
    expect(form.mean.get(2)).toBe(90);
    // Two deviations of 10 and 10 per team over 2 degrees of freedom is under the minimum, so the default spread holds.
    expect(form.sd).toBe(25);
  });

  it('measures the spread once enough weeks are in', () => {
    const schedule = Array.from({ length: 10 }, (_, i) => week(i + 1, 1, i % 2 ? 110 : 90, 2, i % 2 ? 130 : 70, i % 2 ? 'AWAY' : 'HOME'));
    const form = formOf(schedule, 14);

    expect(form.mean.get(1)).toBe(100);
    expect(form.mean.get(2)).toBe(100);
    expect(form.sd).toBeCloseTo(Math.sqrt((10 * 100 + 10 * 900) / 18), 6);
  });
});

describe('beats', () => {
  const form: TeamForm = { mean: new Map([[1, 130], [2, 100], [3, 130]]), sd: 25 };

  it('favours the higher-scoring team and splits evenly between equals', () => {
    expect(beats(form, 1, 3)).toBeCloseTo(0.5, 9);
    expect(beats(form, 1, 2)).toBeCloseTo(0.8019, 3);
    expect(beats(form, 1, 2) + beats(form, 2, 1)).toBeCloseTo(1, 6);
  });

  it('calls a team it knows nothing about a coin flip', () => {
    expect(beats(form, 1, 9)).toBe(0.5);
    expect(beats(undefined, 1, 2)).toBe(0.5);
  });
});

describe('titleOdds', () => {
  it('runs a six-team bracket with byes as coin flips when nothing is known', () => {
    const odds = titleOdds(buildBracket(infoAt(15), quarters()), undefined);

    expect(oddsOf(odds)).toEqual({ 1: 0.25, 2: 0.25, 3: 0.125, 4: 0.125, 5: 0.125, 6: 0.125 });
    expect(odds.reduce((a, b) => a + b.odds, 0)).toBeCloseTo(1, 9);
    expect(odds.slice(0, 2).map(x => x.teamId)).toEqual([1, 2]);
  });

  it('takes ESPN’s live chance for a game in progress', () => {
    const bracket = buildBracket(infoAt(15), quarters({ 3: { winProbability: 0.9 }, 6: { winProbability: 0.1 } }));

    expect(bracket.rounds[0].games.find(g => g.id === 102)?.homeWin).toBe(0.9);
    expect(oddsOf(titleOdds(bracket, undefined))).toMatchObject({ 3: 0.225, 6: 0.025, 1: 0.25 });
  });

  it('uses form for the games still to come', () => {
    const form: TeamForm = { mean: new Map([[1, 150], [2, 100], [3, 100], [4, 100], [5, 100], [6, 100]]), sd: 25 };
    const odds = titleOdds(buildBracket(infoAt(15), quarters()), form);

    expect(odds[0].teamId).toBe(1);
    // Team 1 must beat a 100-point team twice.
    const p = beats(form, 1, 2);
    expect(odds[0].odds).toBeCloseTo(p * p, 9);
    expect(odds.reduce((a, b) => a + b.odds, 0)).toBeCloseTo(1, 9);
  });

  it('drops the teams already knocked out and crowns a champion outright', () => {
    const decided = quarters().map(g => (g.id === 101 ? { ...g, winner: 'AWAY' } : g.id === 102 ? { ...g, winner: 'HOME' } : g));
    const odds = titleOdds(buildBracket(infoAt(16), decided), undefined);
    expect(odds.map(x => x.teamId).sort()).toEqual([1, 2, 3, 5]);
    expect(odds.every(x => x.odds === 0.25)).toBe(true);

    const final = [{ id: 300, matchupPeriodId: 17, playoffTierType: W, winner: 'AWAY', home: side(1, 100), away: side(3, 120) }];
    expect(titleOdds(buildBracket(infoAt(17), final), undefined)).toEqual([{ teamId: 3, odds: 1 }]);
  });

  it('gives no odds before the bracket is set', () => {
    expect(titleOdds(buildBracket(infoAt(12), []), undefined)).toEqual([]);
  });
});

describe('loadBracket title odds', () => {
  it('reads the regular season once into the form it is given, and keeps it', async () => {
    const regular = Array.from({ length: 14 }, (_, i) => ({ matchupPeriodId: i + 1, winner: 'HOME', home: side(1, 150), away: side(2, 100) }));
    const filters: unknown[] = [];
    const fetchImpl: typeof fetch = async (_input, init) => {
      const filter = JSON.parse((init?.headers as Record<string, string>)['X-Fantasy-Filter']);
      filters.push(filter);
      const ids: number[] = filter.schedule.filterMatchupPeriodIds.value;
      const body = { schedule: ids.includes(1) ? regular : quarters() };
      return { ok: true, status: 200, json: async () => body } as unknown as Response;
    };
    const form: { value?: TeamForm } = {};

    const bracket = await loadBracket(infoAt(15), { fetchImpl, form });

    expect(filters).toHaveLength(2);
    expect(filters[1]).toEqual({ schedule: { filterMatchupPeriodIds: { value: Array.from({ length: 14 }, (_, i) => i + 1) } } });
    expect(form.value?.mean.get(1)).toBe(150);
    expect(bracket.titleOdds?.[0].teamId).toBe(1);

    await loadBracket(infoAt(15), { fetchImpl, form });
    expect(filters).toHaveLength(3);
  });

  it('still gives odds when the regular season cannot be read', async () => {
    const fetchImpl: typeof fetch = async (_input, init) => {
      const filter = JSON.parse((init?.headers as Record<string, string>)['X-Fantasy-Filter']);
      if (filter.schedule.filterMatchupPeriodIds.value.includes(1)) return { ok: false, status: 500, json: async () => null } as unknown as Response;
      return { ok: true, status: 200, json: async () => ({ schedule: quarters() }) } as unknown as Response;
    };

    const bracket = await loadBracket(infoAt(15), { fetchImpl, form: {} });

    expect(oddsOf(bracket.titleOdds ?? [])).toMatchObject({ 1: 0.25, 3: 0.125 });
  });
});
