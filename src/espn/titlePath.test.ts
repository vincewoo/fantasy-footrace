import { describe, expect, it } from 'vitest';
import { buildBracket, type Bracket } from './bracket';
import type { LeagueInfo } from './load';
import { slotOdds } from './titleOdds';
import { titlePath } from './titlePath';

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
const side = (teamId: number, totalPoints = 0) => ({ teamId, totalPoints });
const W = 'WINNERS_BRACKET';
const quarters = (w101 = 'UNDECIDED', w102 = 'UNDECIDED') => [
  { id: 100, matchupPeriodId: 15, playoffTierType: W, winner: 'UNDECIDED', home: side(1) },
  { id: 101, matchupPeriodId: 15, playoffTierType: W, winner: w101, home: side(4, 110), away: side(5, 100) },
  { id: 103, matchupPeriodId: 15, playoffTierType: W, winner: 'UNDECIDED', home: side(2) },
  { id: 102, matchupPeriodId: 15, playoffTierType: W, winner: w102, home: side(3, 90), away: side(6, 120) },
];
const withOdds = (bracket: Bracket): Bracket => ({ ...bracket, slotOdds: slotOdds(bracket, undefined) });

describe('titlePath', () => {
  it('walks a quarterfinalist through the rounds still to be drawn, with its rivals and chances', () => {
    const path = titlePath(withOdds(buildBracket(infoAt(15), quarters())), 4)!;

    expect(path.alive).toBe(true);
    expect(path.team.teamId).toBe(4);
    expect(path.steps.map(s => s.kind)).toEqual(['now', 'ahead', 'ahead']);
    expect(path.steps[0].opponent?.teamId).toBe(5);
    expect(path.steps[0].win).toBeCloseTo(0.5, 9);
    // The bye team sits in the other half of its semifinal.
    expect(path.steps[1].rivals).toEqual([{ teamId: 1, odds: 1 }]);
    expect(path.steps[1].win).toBeCloseTo(0.25, 9);
    expect(path.steps[2].rivals?.map(r => r.teamId).sort()).toEqual([2, 3, 6]);
    expect(path.steps[2].win).toBeCloseTo(0.125, 9);
  });

  it('calls a game not started yet the next one', () => {
    expect(titlePath(buildBracket(infoAt(14), quarters()), 4)?.steps[0].kind).toBe('next');
  });

  it('starts a bye team with its bye', () => {
    const path = titlePath(withOdds(buildBracket(infoAt(15), quarters())), 2)!;
    expect(path.steps.map(s => s.kind)).toEqual(['bye', 'ahead', 'ahead']);
    expect(path.steps[0].win).toBe(1);
    expect(path.steps[1].rivals?.map(r => r.teamId).sort()).toEqual([3, 6]);
  });

  it('records the wins, and stops at the loss', () => {
    const semis = [
      ...quarters('HOME', 'AWAY'),
      { id: 200, matchupPeriodId: 16, playoffTierType: W, winner: 'UNDECIDED', home: side(1), away: side(4) },
      { id: 201, matchupPeriodId: 16, playoffTierType: W, winner: 'UNDECIDED', home: side(2), away: side(6) },
    ];
    const bracket = withOdds(buildBracket(infoAt(16), semis));

    const winner = titlePath(bracket, 6)!;
    expect(winner.steps.map(s => s.kind)).toEqual(['won', 'now', 'ahead']);
    expect(winner.steps[0].opponent?.teamId).toBe(3);
    expect(winner.steps[2].rivals?.map(r => r.teamId).sort()).toEqual([1, 4]);

    const loser = titlePath(bracket, 3)!;
    expect(loser.alive).toBe(false);
    expect(loser.steps.map(s => s.kind)).toEqual(['lost']);
    expect(loser.steps[0].win).toBe(0);
  });

  it('knows nothing of a team outside the bracket', () => {
    expect(titlePath(withOdds(buildBracket(infoAt(15), quarters())), 9)).toBeNull();
  });

  it('leaves the chances out when no odds were worked out', () => {
    const path = titlePath(buildBracket(infoAt(15), quarters()), 4)!;
    expect(path.steps.map(s => s.win)).toEqual([undefined, undefined, undefined]);
    expect(path.steps[1].rivals).toEqual([]);
  });
});
