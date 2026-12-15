import { describe, expect, it } from 'vitest';
import { buildBracket } from './bracket';
import { loungeOdds } from './ladder';
import type { LeagueInfo } from './load';
import type { TeamForm } from './titleOdds';

// Twelve teams: seeds 1-8 in a three-week title bracket, 9-12 in the consolation ladder.
const periods: Record<string, number[]> = {};
for (let p = 1; p <= 17; p++) periods[String(p)] = [p];
const settings = { scheduleSettings: { matchupPeriodCount: 14, matchupPeriods: periods } };
const ids = Array.from({ length: 12 }, (_, i) => i + 1);
const teams = ids.map(id => ({ id, name: `Team ${id}`, owner: `owner${id}` }));
const infoAt = (week: number): LeagueInfo => ({
  week,
  name: 'League',
  teams,
  raw: { settings, teams: ids.map(id => ({ id, playoffSeed: id })) },
});

const side = (teamId: number, totalPoints = 0) => ({ teamId, totalPoints });
let nextId = 100;
const game = (period: number, tier: string, home: number, away: number, winner = 'UNDECIDED', hp = 0, ap = 0) => ({
  id: nextId++,
  matchupPeriodId: period,
  playoffTierType: tier,
  winner,
  home: side(home, hp),
  away: side(away, ap),
});
const W = 'WINNERS_BRACKET';
const C = 'LOSERS_CONSOLATION_LADDER';
const P = 'WINNERS_CONSOLATION_LADDER';

const week15 = (winner = 'UNDECIDED') => [
  game(15, W, 1, 8, winner),
  game(15, W, 4, 5, winner),
  game(15, W, 2, 7, winner),
  game(15, W, 3, 6, winner),
  game(15, C, 10, 9, winner),
  game(15, C, 12, 11, winner),
];

const oddsOf = (list: { teamId: number; odds: number }[]) => Object.fromEntries(list.map(x => [x.teamId, Number(x.odds.toFixed(4))]));

describe('buildLadders', () => {
  it('lays out ESPN’s consolation ladder: winners meet, losers meet, every week to the end', () => {
    const ladder = buildBracket(infoAt(15), week15()).ladders!.find(l => l.tier === C)!;

    expect(ladder.label).toBe('CONSOLATION LADDER');
    expect(ladder.rounds.map(r => [r.number, r.period, r.slots.map(s => s.code)])).toEqual([
      [1, 15, ['GmC1', 'GmC2']],
      [2, 16, ['GmC3', 'GmC4']],
      [3, 17, ['GmC5', 'GmC6']],
    ]);
    const [r1, r2, r3] = ladder.rounds;
    expect(r1.slots.map(s => [s.game?.home.teamId, s.game?.away?.teamId])).toEqual([[10, 9], [12, 11]]);
    expect(r1.slots.map(s => s.to)).toEqual([{ W: 'GmC3', L: 'GmC4' }, { W: 'GmC3', L: 'GmC4' }]);
    expect(r2.slots.map(s => s.to)).toEqual([{ W: 'GmC5', L: 'GmC6' }, { W: 'GmC5', L: 'GmC6' }]);
    expect(r2.slots[1].feeds.map(f => f.label)).toEqual(['LOSER GmC1', 'LOSER GmC2']);
    expect(r3.slots.every(s => !s.game && s.to === undefined)).toBe(true);
  });

  it('takes each title-bracket loser into the winner’s consolation ladder the week after', () => {
    const ladder = buildBracket(infoAt(15), week15()).ladders!.find(l => l.tier === P)!;

    expect(ladder.label).toBe("WINNER'S CONSOLATION LADDER");
    expect(ladder.rounds.map(r => [r.number, r.slots.length])).toEqual([[2, 2], [3, 3]]);
    expect(ladder.rounds[0].slots[0].feeds.map(f => f.label)).toEqual(['QUARTERFINAL LOSER', 'QUARTERFINAL LOSER']);
    expect(ladder.rounds[0].slots[0].teams.sort((a, b) => a - b)).toEqual([1, 4, 5, 8]);
    // The semifinal losers play for third at the top, then the ladder's winners, then its losers.
    expect(ladder.rounds[1].slots.map(s => s.feeds.map(f => f.label))).toEqual([
      ['SEMIFINAL LOSER', 'SEMIFINAL LOSER'],
      ['WINNER GmP1', 'WINNER GmP2'],
      ['LOSER GmP1', 'LOSER GmP2'],
    ]);
  });

  it('puts each game ESPN draws into the slot its teams came through', () => {
    // Home teams win week 15: 10 and 12 go up, 9 and 11 go down; ESPN draws the losers' game first.
    const schedule = [...week15('HOME'), game(16, C, 9, 11), game(16, C, 10, 12), game(16, P, 8, 5), game(16, P, 7, 6)];
    const ladders = buildBracket(infoAt(16), schedule).ladders!;
    const c = ladders.find(l => l.tier === C)!;

    expect(c.rounds[1].slots.map(s => [s.code, s.game?.home.teamId])).toEqual([['GmC3', 10], ['GmC4', 9]]);
    expect(c.rounds[2].slots.map(s => s.teams.sort((a, b) => a - b))).toEqual([[9, 10, 11, 12], [9, 10, 11, 12]]);
    expect(ladders.find(l => l.tier === P)!.rounds[0].slots.map(s => s.game?.home.teamId)).toEqual([8, 7]);
  });

  it('draws no ladders for a league without placement games', () => {
    expect(buildBracket(infoAt(15), week15().filter(g => g.playoffTierType === W)).ladders).toBeUndefined();
  });
});

describe('loungeOdds', () => {
  it('gives every ladder team a quarter as coin flips', () => {
    const odds = loungeOdds(buildBracket(infoAt(15), week15()).ladders!, undefined);
    expect(oddsOf(odds)).toEqual({ 9: 0.25, 10: 0.25, 11: 0.25, 12: 0.25 });
  });

  it('weighs the weak team most likely to sink, and sums to one', () => {
    const form: TeamForm = { mean: new Map([[9, 110], [10, 110], [11, 110], [12, 80]]), sd: 25 };
    const odds = loungeOdds(buildBracket(infoAt(15), week15()).ladders!, form);
    expect(odds[0].teamId).toBe(12);
    expect(odds.reduce((a, b) => a + b.odds, 0)).toBeCloseTo(1, 9);
  });

  it('narrows to the losers’ game once results are in, and names the team once it is lost', () => {
    const r2 = [...week15('HOME'), game(16, C, 10, 12, 'HOME'), game(16, C, 9, 11, 'AWAY')];
    // 9 lost twice, 11 once: they meet the round-two winners and losers in week 17.
    const at17 = loungeOdds(buildBracket(infoAt(17), r2).ladders!, undefined);
    expect(oddsOf(at17)).toEqual({ 9: 0.5, 12: 0.5 });

    const done = [...r2, game(17, C, 10, 11), game(17, C, 12, 9, 'HOME')];
    expect(loungeOdds(buildBracket(infoAt(18), done).ladders!, undefined)).toEqual([{ teamId: 9, odds: 1 }]);
  });
});
