import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect, it } from 'vitest';
import { LEAGUE_ID, SEASON } from './client';
import { listTeams } from './slate';
import { couldaFromWeek, loadCoulda } from './playoffCoulda';
import type { LeagueInfo } from './load';

const HERE = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string): any => JSON.parse(readFileSync(join(HERE, 'fixtures', name), 'utf8'));

const league = fixture('week3-pregame.json');
const live = fixture('matchup-week3-live-1141.json');
const season = fixture('season-2026-proteams.json');
const info: LeagueInfo = { week: 3, name: league.settings.name, teams: listTeams(league), raw: league };

const actual = (teamId: number): number => {
  const entry = live.schedule.find((m: any) => m.home.teamId === teamId || m.away.teamId === teamId);
  const side = entry.home.teamId === teamId ? entry.home : entry.away;
  return side.totalPointsLive ?? side.totalPoints;
};

it('scores the best lineup each team could have started, never below what it did start', () => {
  const ids = [1, 2, 3];
  const values = couldaFromWeek(info, 3, live.schedule, season, ids);

  expect(Object.keys(values).map(Number).sort((a, b) => a - b)).toEqual(ids);
  for (const id of ids) expect(values[id]).toBeGreaterThanOrEqual(actual(id) - 0.05);
});

it('leaves out a team with no matchup that week', () => {
  expect(couldaFromWeek(info, 3, live.schedule.filter((m: any) => m.home.teamId !== 1 && m.away.teamId !== 1), season, [1])).toEqual({});
});

it('reads the week once and reuses a season it is given', async () => {
  const urls: string[] = [];
  const fetchImpl: typeof fetch = async input => {
    urls.push(String(input));
    return { ok: true, status: 200, json: async () => ({ schedule: live.schedule }) } as unknown as Response;
  };

  const values = await loadCoulda(info, 3, [1], { fetchImpl, season });

  expect(urls).toHaveLength(1);
  expect(urls[0]).toContain(`/seasons/${SEASON}/segments/0/leagues/${LEAGUE_ID}?`);
  expect(urls[0]).toContain('scoringPeriodId=3');
  expect(values[1]).toBeGreaterThan(0);
});
