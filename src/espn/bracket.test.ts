import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildBracket, loadBracket, playoffPeriodsOf } from './bracket';
import type { LeagueInfo } from './load';

const HERE = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string): any => JSON.parse(readFileSync(join(HERE, 'fixtures', name), 'utf8'));

const periods: Record<string, number[]> = {};
for (let p = 1; p <= 17; p++) periods[String(p)] = [p];

const settings = { scheduleSettings: { matchupPeriodCount: 14, matchupPeriods: periods } };

// Seeds 1-6 in the title bracket; 7 and 8 play for pride.
const teams = [1, 2, 3, 4, 5, 6, 7, 8].map(id => ({ id, name: `Team ${id}`, owner: `owner${id}` }));
const infoAt = (week: number): LeagueInfo => ({
  week,
  name: 'League',
  teams,
  raw: { settings, teams: teams.map(t => ({ id: t.id, playoffSeed: t.id })) },
});

const side = (teamId: number, totalPoints: number, totalPointsLive?: number) => ({
  teamId,
  totalPoints,
  ...(totalPointsLive !== undefined ? { totalPointsLive } : {}),
});

const round1 = [
  { id: 101, matchupPeriodId: 15, playoffTierType: 'WINNERS_BRACKET', winner: 'UNDECIDED', home: side(4, 0, 61.2), away: side(5, 0, 70.4) },
  { id: 100, matchupPeriodId: 15, playoffTierType: 'WINNERS_BRACKET', winner: 'UNDECIDED', home: side(1, 0) },
  { id: 102, matchupPeriodId: 15, playoffTierType: 'WINNERS_BRACKET', winner: 'UNDECIDED', home: side(3, 0, 80), away: side(6, 0, 12) },
  { id: 103, matchupPeriodId: 15, playoffTierType: 'WINNERS_BRACKET', winner: 'UNDECIDED', home: side(2, 0) },
  { id: 104, matchupPeriodId: 15, playoffTierType: 'LOSERS_CONSOLATION_LADDER', winner: 'UNDECIDED', home: side(7, 0, 40), away: side(8, 0, 41) },
  { id: 90, matchupPeriodId: 14, playoffTierType: 'NONE', winner: 'HOME', home: side(1, 100), away: side(2, 90) },
];

describe('playoffPeriodsOf', () => {
  it('lists the matchup periods after the regular season', () => {
    expect(playoffPeriodsOf(settings)).toEqual([15, 16, 17]);
  });

  it('is empty when ESPN does not give the regular season length', () => {
    expect(playoffPeriodsOf(fixture('matchup-week3-live-1047.json').settings)).toEqual([]);
    expect(playoffPeriodsOf(undefined)).toEqual([]);
  });
});

describe('buildBracket', () => {
  it('lays out a six-team bracket with two byes and the rounds still to come', () => {
    const bracket = buildBracket(infoAt(15), round1);

    expect(bracket.rounds.map(r => r.label)).toEqual(['QUARTERFINALS', 'SEMIFINALS', 'CHAMPIONSHIP']);
    expect(bracket.rounds.map(r => [r.games.length, r.open])).toEqual([[4, 0], [0, 2], [0, 1]]);
    expect(bracket.rounds[0].games.map(g => g.id)).toEqual([100, 103, 102, 101]);
    expect(bracket.rounds[0].weeks).toEqual([15]);
    expect(bracket.lastRegularWeek).toBe(14);
    expect(bracket.champion).toBeUndefined();
  });

  it('reads a bye, live scores and the seeds', () => {
    const [bye, , live] = buildBracket(infoAt(15), round1).rounds[0].games;

    expect(bye.away).toBeUndefined();
    expect(bye.home).toMatchObject({ teamId: 1, seed: 1, name: 'Team 1', owner: 'owner1' });
    expect(live.state).toBe('now');
    expect(live.home).toMatchObject({ teamId: 3, seed: 3, score: 80, won: false });
    expect(live.away).toMatchObject({ teamId: 6, score: 12, won: false });
  });

  it('keeps consolation games out of the title bracket', () => {
    const bracket = buildBracket(infoAt(15), round1);

    expect(bracket.consolation).toHaveLength(1);
    expect(bracket.consolation[0].games.map(g => g.id)).toEqual([104]);
    expect(bracket.rounds.flatMap(r => r.games).some(g => g.id === 104)).toBe(false);
  });

  it('takes final scores and the winner once ESPN decides a game, and crowns the champion', () => {
    const schedule = [
      { ...round1[2], winner: 'HOME', home: side(3, 120.5, 0), away: side(6, 99.1, 0) },
      { ...round1[0], winner: 'AWAY', home: side(4, 88, 0), away: side(5, 101, 0) },
      round1[1],
      round1[3],
      { id: 200, matchupPeriodId: 16, playoffTierType: 'WINNERS_BRACKET', winner: 'HOME', home: side(1, 130), away: side(5, 110) },
      { id: 201, matchupPeriodId: 16, playoffTierType: 'WINNERS_BRACKET', winner: 'AWAY', home: side(2, 90), away: side(3, 95) },
      { id: 300, matchupPeriodId: 17, playoffTierType: 'WINNERS_BRACKET', winner: 'AWAY', home: side(1, 101.3), away: side(3, 140.2) },
      { id: 301, matchupPeriodId: 17, playoffTierType: 'WINNERS_CONSOLATION_LADDER', winner: 'HOME', home: side(5, 90), away: side(2, 80) },
    ];
    const bracket = buildBracket(infoAt(17), schedule);

    const first = bracket.rounds[0].games.find(g => g.id === 102)!;
    expect(first.state).toBe('final');
    expect(first.home).toMatchObject({ score: 120.5, won: true });
    expect(first.away).toMatchObject({ score: 99.1, won: false });
    expect(bracket.rounds.map(r => [r.games.length, r.open])).toEqual([[4, 0], [2, 0], [1, 0]]);
    expect(bracket.champion).toMatchObject({ teamId: 3, name: 'Team 3', seed: 3, score: 140.2 });
    expect(bracket.consolation.map(r => r.games.map(g => g.id))).toEqual([[301]]);
  });

  it('draws no champion for a tie or a final still being played', () => {
    const final = { id: 300, matchupPeriodId: 17, playoffTierType: 'WINNERS_BRACKET', home: side(1, 0, 50), away: side(3, 0, 60) };

    expect(buildBracket(infoAt(17), [{ ...final, winner: 'UNDECIDED' }]).champion).toBeUndefined();
    expect(buildBracket(infoAt(17), [{ ...final, winner: 'TIE' }]).champion).toBeUndefined();
    expect(buildBracket(infoAt(17), [{ ...final, winner: 'TIE' }]).rounds[2].games[0].state).toBe('final');
  });

  it('shows only empty rounds before the playoffs', () => {
    const bracket = buildBracket(infoAt(12), round1.slice(5));

    expect(bracket.rounds.map(r => r.games.length + r.open)).toEqual([0, 0, 0]);
    expect(bracket.consolation).toEqual([]);
    expect(bracket.lastRegularWeek).toBe(14);
  });

  it('skips an entry for a team the league does not know', () => {
    const stray = { id: 9, matchupPeriodId: 15, playoffTierType: 'WINNERS_BRACKET', winner: 'UNDECIDED', home: side(99, 0) };
    expect(buildBracket(infoAt(15), [stray]).rounds[0].games).toEqual([]);
  });
});

describe('loadBracket', () => {
  it('reads the playoff periods in one filtered league call', async () => {
    const calls: { url: string; init?: RequestInit }[] = [];
    const fetchImpl: typeof fetch = async (input, init) => {
      calls.push({ url: String(input), init });
      return { ok: true, status: 200, json: async () => ({ schedule: round1 }) } as unknown as Response;
    };

    const bracket = await loadBracket(infoAt(15), { fetchImpl });

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toContain('view=mMatchupScore&view=mLiveScoring');
    expect(calls[0].url).not.toContain('scoringPeriodId');
    const headers = calls[0].init?.headers as Record<string, string>;
    expect(JSON.parse(headers['X-Fantasy-Filter'])).toEqual({ schedule: { filterMatchupPeriodIds: { value: [15, 16, 17] } } });
    expect(bracket.rounds[0].games).toHaveLength(4);
  });
});
