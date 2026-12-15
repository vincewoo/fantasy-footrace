import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { buildBracket, loadBracket, loserOf, playoffOf, playoffPeriodsOf, seedOrder, withCoulda } from './bracket';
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
    // Bracket order: 1's bye sits beside 4 v 5, whose winner it meets; 2's bye beside 3 v 6.
    expect(bracket.rounds[0].games.map(g => g.id)).toEqual([100, 101, 103, 102]);
    expect(bracket.rounds[0].weeks).toEqual([15]);
    expect(bracket.lastRegularWeek).toBe(14);
    expect(bracket.champion).toBeUndefined();
  });

  it('reads a bye, live scores and the seeds', () => {
    const games = buildBracket(infoAt(15), round1).rounds[0].games;
    const bye = games.find(g => g.id === 100)!;
    const live = games.find(g => g.id === 102)!;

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

describe('bracket order', () => {
  it('pairs seeds so neighbours meet in the next round', () => {
    expect(seedOrder(2)).toEqual([1, 2]);
    expect(seedOrder(4)).toEqual([1, 4, 2, 3]);
    expect(seedOrder(8)).toEqual([1, 8, 4, 5, 2, 7, 3, 6]);
  });

  it('puts each later game below the two games that fed it, whatever order ESPN lists them in', () => {
    const schedule = [
      ...round1.slice(0, 4),
      { id: 201, matchupPeriodId: 16, playoffTierType: 'WINNERS_BRACKET', winner: 'UNDECIDED', home: side(2, 0), away: side(6, 0) },
      { id: 200, matchupPeriodId: 16, playoffTierType: 'WINNERS_BRACKET', winner: 'UNDECIDED', home: side(5, 0), away: side(1, 0) },
    ];
    const [first, semis] = buildBracket(infoAt(16), schedule).rounds;

    expect(first.games.map(g => g.id)).toEqual([100, 101, 103, 102]);
    expect(semis.games.map(g => g.id)).toEqual([200, 201]);
  });

  it('runs a full eight-team field 1 v 8, 4 v 5, 2 v 7, 3 v 6', () => {
    const W = 'WINNERS_BRACKET';
    const g = (id: number, a: number, b: number) => ({ id, matchupPeriodId: 15, playoffTierType: W, winner: 'UNDECIDED', home: side(a, 0), away: side(b, 0) });
    const first = buildBracket(infoAt(15), [g(1, 3, 6), g(2, 1, 8), g(3, 2, 7), g(4, 4, 5)]).rounds[0];

    expect(first.games.map(x => [x.home.teamId, x.away?.teamId])).toEqual([[1, 8], [4, 5], [2, 7], [3, 6]]);
  });
});

describe('playoffOf', () => {
  it('reads the round and what is on the line', () => {
    expect(playoffOf({ matchupPeriodId: 15, playoffTierType: 'WINNERS_BRACKET' }, settings)).toEqual({ round: 'QUARTERFINAL', stakes: 'advance' });
    expect(playoffOf({ matchupPeriodId: 16, playoffTierType: 'WINNERS_BRACKET' }, settings)).toEqual({ round: 'SEMIFINAL', stakes: 'advance' });
    expect(playoffOf({ matchupPeriodId: 17, playoffTierType: 'WINNERS_BRACKET' }, settings)).toEqual({ round: 'CHAMPIONSHIP', stakes: 'title' });
    expect(playoffOf({ matchupPeriodId: 17, playoffTierType: 'WINNERS_CONSOLATION_LADDER' }, settings)).toEqual({ round: 'CONSOLATION', stakes: 'consolation' });
  });

  it('is undefined in the regular season, and still sends a loser home without the season length', () => {
    expect(playoffOf({ matchupPeriodId: 3, playoffTierType: 'NONE' }, settings)).toBeUndefined();
    expect(playoffOf({ matchupPeriodId: 3 }, settings)).toBeUndefined();
    expect(playoffOf({ matchupPeriodId: 15, playoffTierType: 'WINNERS_BRACKET' }, {})).toEqual({ round: 'PLAYOFFS', stakes: 'advance' });
  });
});

describe('playoff coulda been', () => {
  const decided = [
    { ...round1[2], winner: 'HOME', home: side(3, 120.5), away: side(6, 99.1) },
    { ...round1[0], winner: 'AWAY', home: side(4, 88), away: side(5, 101) },
    round1[1],
    round1[3],
    { ...round1[4], winner: 'HOME', home: side(7, 90), away: side(8, 80) },
  ];

  it('names the loser of a finished title-bracket game only', () => {
    const games = buildBracket(infoAt(16), decided).rounds[0].games;
    expect(games.map(g => loserOf(g)?.teamId)).toEqual([undefined, 4, undefined, 6]);
    const tie = buildBracket(infoAt(16), [{ ...decided[0], winner: 'TIE' }]).rounds[0].games[0];
    expect(loserOf(tie)).toBeUndefined();
  });

  it('stamps each loser with its Coulda Been from the cache', () => {
    const bracket = withCoulda(buildBracket(infoAt(16), decided), new Map([['15:6', 131.2], ['15:7', 99]]), settings);
    const games = bracket.rounds[0].games;

    expect(games.find(g => g.id === 102)?.coulda).toEqual({ teamId: 6, value: 131.2 });
    expect(games.find(g => g.id === 101)?.coulda).toBeUndefined();
    expect(bracket.consolation[0].games[0].coulda).toBeUndefined();
  });

  it('reads each finished week once, sharing one season, and keeps the result across loads', async () => {
    const live = fixture('matchup-week3-live-1141.json');
    const league = fixture('week3-pregame.json');
    // Week 3's real rosters stand in for a finished playoff week: team 1 lost to team 2, team 3 to team 6.
    const info: LeagueInfo = {
      week: 16,
      name: 'League',
      teams: [1, 2, 3, 6].map(id => ({ id, name: `Team ${id}`, owner: 'x' })),
      raw: { ...league, settings: { ...league.settings, scheduleSettings: { matchupPeriodCount: 2, matchupPeriods: { 1: [1], 2: [2], 3: [3], 4: [4], 5: [5] } } } },
    };
    const playoff = [
      { id: 1, matchupPeriodId: 3, playoffTierType: 'WINNERS_BRACKET', winner: 'AWAY', home: side(1, 80), away: side(2, 90) },
      { id: 2, matchupPeriodId: 3, playoffTierType: 'WINNERS_BRACKET', winner: 'AWAY', home: side(3, 70), away: side(6, 75) },
    ];
    const urls: string[] = [];
    const fetchImpl: typeof fetch = async input => {
      const url = String(input);
      urls.push(url);
      const body = url.includes('scoringPeriodId=3')
        ? { schedule: live.schedule }
        : url.includes('/leagues/')
          ? { schedule: playoff }
          : fixture('season-2026-proteams.json');
      return { ok: true, status: 200, json: async () => body } as unknown as Response;
    };
    const cache = new Map<string, number>();

    const first = await loadBracket(info, { fetchImpl, coulda: cache });

    expect(urls.filter(u => u.includes('scoringPeriodId=3'))).toHaveLength(1);
    expect(urls.filter(u => !u.includes('/leagues/'))).toHaveLength(1);
    expect([...cache.keys()].sort()).toEqual(['3:1', '3:3']);
    expect(first.rounds[0].games.map(g => g.coulda?.teamId)).toEqual([1, 3]);

    urls.length = 0;
    await loadBracket(info, { fetchImpl, coulda: cache });
    expect(urls).toHaveLength(1);
  });

  it('still draws the bracket when a week cannot be read', async () => {
    const fetchImpl: typeof fetch = async input => {
      const url = String(input);
      if (url.includes('scoringPeriodId')) return { ok: false, status: 500, json: async () => null } as unknown as Response;
      return { ok: true, status: 200, json: async () => ({ schedule: decided }) } as unknown as Response;
    };

    const bracket = await loadBracket(infoAt(16), { fetchImpl });

    expect(bracket.rounds[0].games).toHaveLength(4);
    expect(bracket.rounds[0].games.every(g => g.coulda === undefined)).toBe(true);
  });
});
