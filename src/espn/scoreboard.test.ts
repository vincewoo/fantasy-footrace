import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Player } from '../model/types';
import { buildSlate } from './slate';
import {
  fetchScoreboard,
  gameLabel,
  gamesOf,
  scoreboardUrl,
  statusesByTeam,
  withGameStatus,
  type GameStatus,
} from './scoreboard';

const HERE = dirname(fileURLToPath(import.meta.url));
const fixture = (name: string): any => JSON.parse(readFileSync(join(HERE, 'fixtures', name), 'utf8'));

const scoreboard = fixture('scoreboard-week3-sun-am.json');
const league = fixture('week3-pregame.json');
const season = fixture('season-2026-proteams.json');
const slate = buildSlate(league, season, 1, { timeZone: 'America/New_York' });

type Call = { url: string; init: RequestInit | undefined };

function fakeResponse(status: number, body: unknown): Response {
  return { ok: status >= 200 && status < 300, status, json: async () => body } as unknown as Response;
}

function fakeFetch(result: Response | Error): { calls: Call[]; fetchImpl: typeof fetch } {
  const calls: Call[] = [];
  const fetchImpl: typeof fetch = async (input, init) => {
    calls.push({ url: String(input), init });
    if (result instanceof Error) throw result;
    return result;
  };
  return { calls, fetchImpl };
}

const bufStatus = (edit: Partial<GameStatus>): GameStatus => ({
  state: 'in',
  name: 'STATUS_IN_PROGRESS',
  period: 1,
  displayClock: '0:00',
  shortDetail: '',
  completed: false,
  ...edit,
});

describe('scoreboardUrl', () => {
  it('asks the public site API for the regular-season week', () => {
    expect(scoreboardUrl(2026, 3)).toBe(
      'https://site.api.espn.com/apis/site/v2/sports/football/nfl/scoreboard?seasontype=2&week=3&dates=2026',
    );
  });
});

describe('fetchScoreboard', () => {
  it('GETs the week without credentials and returns the parsed body', async () => {
    const { calls, fetchImpl } = fakeFetch(fakeResponse(200, scoreboard));

    await expect(fetchScoreboard(2026, 3, { fetchImpl })).resolves.toEqual(scoreboard);

    expect(calls).toHaveLength(1);
    expect(calls[0].url).toBe(scoreboardUrl(2026, 3));
    expect(calls[0].init?.method).toBe('GET');
    expect(calls[0].init?.credentials).toBe('omit');
    expect(calls[0].init?.headers).toBeUndefined();
  });

  it('rejects with the status on a non-2xx', async () => {
    const { fetchImpl } = fakeFetch(fakeResponse(500, {}));

    await expect(fetchScoreboard(2026, 3, { fetchImpl })).rejects.toThrow('500');
  });

  it('rejects with the cause of a thrown fetch', async () => {
    const { fetchImpl } = fakeFetch(new TypeError('Failed to fetch'));

    await expect(fetchScoreboard(2026, 3, { fetchImpl })).rejects.toThrow('Failed to fetch');
  });
});

describe('the recorded Sunday morning scoreboard', () => {
  it('has 16 events, 15 not started and 1 final', () => {
    const states: Record<string, number> = {};
    for (const event of scoreboard.events) {
      const state = event.competitions[0].status.type.state;
      states[state] = (states[state] ?? 0) + 1;
    }

    expect(scoreboard.events).toHaveLength(16);
    expect(states).toEqual({ pre: 15, post: 1 });
  });
});

describe('statusesByTeam', () => {
  const statuses = statusesByTeam(scoreboard);

  it('keys every one of the 32 teams by its own abbrev', () => {
    expect(Object.keys(statuses)).toHaveLength(32);
    expect(Object.keys(statuses).sort()).toEqual(
      ['ATL','BUF','CHI','CIN','CLE','DAL','DEN','DET','GB','TEN','IND','KC','LV','LAR','MIA','MIN','NE','NO','NYG','NYJ','PHI','ARI','PIT','LAC','SF','SEA','TB','WSH','CAR','JAX','BAL','HOU'].sort(),
    );
  });

  it('maps ESPN id 28 to the abbrev proTeams.ts holds for it', () => {
    expect(statuses.WSH).toBeDefined();
    expect(statuses.WSH.state).toBe('pre');
  });

  it('gives both competitors of the finished game the final status', () => {
    expect(statuses.GB).toMatchObject({ state: 'post', completed: true, shortDetail: 'Final', period: 4 });
    expect(statuses.ATL).toEqual(statuses.GB);
  });

  it('gives both competitors of a scheduled game the same pre status', () => {
    expect(statuses.BUF).toMatchObject({ state: 'pre', shortDetail: '9/27 - 1:00 PM EDT', period: 0 });
    expect(statuses.LAC).toEqual(statuses.BUF);
  });

  it('skips an event with an unknown team id instead of throwing', () => {
    const one = {
      events: [
        {
          competitions: [
            {
              status: { clock: 0, displayClock: '0:00', period: 0, type: scoreboard.events[0].competitions[0].status.type },
              competitors: [{ team: { id: '9' } }, { team: { id: '31' } }, { team: { id: 'x' } }, {}],
            },
          ],
        },
      ],
    };

    expect(statusesByTeam(one)).toEqual({ GB: statuses.BUF });
  });

  it('returns nothing for a body without events', () => {
    expect(statusesByTeam({})).toEqual({});
    expect(statusesByTeam(null)).toEqual({});
  });
});

describe('gameLabel', () => {
  const statuses = statusesByTeam(scoreboard);

  it('reads the final and the not started games', () => {
    expect(gameLabel(statuses.GB)).toBe('FINAL');
    expect(gameLabel(statuses.BUF)).toBeNull();
  });

  it('reads the clock of a game in progress', () => {
    expect(gameLabel(bufStatus({ period: 2, displayClock: '4:31' }))).toBe('Q2 4:31');
    expect(gameLabel(bufStatus({ period: 5, displayClock: '2:10' }))).toBe('OT 2:10');
  });

  it('reads halftime and the end of a period', () => {
    expect(gameLabel(bufStatus({ name: 'STATUS_HALFTIME', period: 2 }))).toBe('HALF');
    expect(gameLabel(bufStatus({ name: 'STATUS_END_PERIOD', period: 3 }))).toBe('END Q3');
    expect(gameLabel(bufStatus({ name: 'STATUS_END_PERIOD', period: 5 }))).toBe('END OT');
  });

  it('uppercases the detail of a game that ended without being completed', () => {
    expect(gameLabel(bufStatus({ state: 'post', completed: false, shortDetail: 'Postponed' }))).toBe('POSTPONED');
  });
});

describe('withGameStatus', () => {
  const statuses: Record<string, GameStatus> = {
    ...statusesByTeam(scoreboard),
    DET: bufStatus({ period: 2, displayClock: '4:31' }),
  };
  const withStatus = withGameStatus(slate, statuses, 0.5);

  it('replaces the timeline label with the game clock at the live moment', () => {
    const goff = slate.lanes[0].me;
    expect(goff.team).toBe('DET');
    expect(withStatus.statusLabel(goff, 0.5)).toBe('Q2 4:31');
  });

  it('keeps the timeline label while replaying', () => {
    const goff = slate.lanes[0].me;
    expect(slate.statusLabel(goff, 0.3)).toBe('LIVE');
    expect(withStatus.statusLabel(goff, 0.3)).toBe('LIVE');
  });

  it('keeps the timeline label for a game that has not started', () => {
    const buf = { ...slate.lanes[0].me, team: 'BUF' };
    expect(withStatus.statusLabel(buf, 0.5)).toBe(slate.statusLabel(buf, 0.5));
  });

  it('keeps the timeline label for a team the scoreboard does not list', () => {
    const bears = { ...slate.lanes[0].me, team: 'CHI' };
    const without = withGameStatus(slate, { DET: statuses.DET }, 0.5);
    expect(without.statusLabel(bears, 0.5)).toBe(slate.statusLabel(bears, 0.5));
  });

  it('returns an otherwise identical slate with the same events', () => {
    expect(withStatus.events).toBe(slate.events);
    expect(withStatus.lanes).toBe(slate.lanes);
    expect(withStatus.me).toBe(slate.me);
    expect(withStatus.opp).toBe(slate.opp);
    expect(withStatus.teamColors).toBe(slate.teamColors);
    expect(withStatus.clockLabel).toBe(slate.clockLabel);
    expect(withStatus.axis).toBe(slate.axis);
    expect(withStatus).not.toBe(slate);
  });

  it('leaves the slate it was given alone', () => {
    const player: Player = slate.lanes[0].me;
    expect(slate.statusLabel(player, 0.3)).toBe('LIVE');
    expect(slate.statusLabel(player, 0.45)).toBe('FINAL');
  });
});

describe('gamesOf', () => {
  const team = (id: string, homeAway: 'home' | 'away', score?: string) =>
    score === undefined ? { homeAway, team: { id } } : { homeAway, team: { id }, score };

  const status = (period: number, displayClock: string, type: any) => ({ period, displayClock, type });

  const scheduled = { state: 'pre', name: 'STATUS_SCHEDULED', shortDetail: '9/27 - 1:00 PM EDT', completed: false };

  const event = (id: string, date: string, competitors: any[], type: any = scheduled, period = 0, clock = '0:00') => ({
    id,
    date,
    competitions: [{ status: status(period, clock, type), competitors }],
  });

  it('makes one game out of every event of the fixture, in kickoff order', () => {
    const games = gamesOf(scoreboard);

    expect(games).toHaveLength(16);
    for (let i = 1; i < games.length; i++) {
      expect(games[i].date).toBeGreaterThanOrEqual(games[i - 1].date);
    }
    expect(games[0]).toMatchObject({
      id: scoreboard.events[14].id,
      date: Date.parse(scoreboard.events[14].date),
      away: { abbrev: 'ATL', score: 35 },
      home: { abbrev: 'GB', score: 14 },
      state: 'post',
      label: 'FINAL',
    });
    expect(games.slice(1, 3).map(game => game.id)).toEqual([
      scoreboard.events[0].id,
      scoreboard.events[1].id,
    ]);
    expect(games[1]).toMatchObject({
      date: Date.parse(scoreboard.events[0].date),
      away: { abbrev: 'LAC', score: 0 },
      home: { abbrev: 'BUF', score: 0 },
      state: 'pre',
      label: '9/27 - 1:00 PM EDT',
    });
  });

  it('names both sides of every game after one of the 32 pro teams', () => {
    const games = gamesOf(scoreboard);
    const abbrevs = new Set(games.flatMap(game => [game.away.abbrev, game.home.abbrev]));

    expect(abbrevs.size).toBe(32);
    for (const game of games) {
      expect(game.away.abbrev).toMatch(/^[A-Z]{2,3}$/);
      expect(game.home.abbrev).toMatch(/^[A-Z]{2,3}$/);
    }
  });

  it('reads the clock and both scores of a game in progress', () => {
    const body = {
      events: [
        event(
          '1',
          '2026-09-27T17:00Z',
          [team('2', 'home', '17'), team('24', 'away', '24')],
          { state: 'in', name: 'STATUS_IN_PROGRESS', shortDetail: '9/27 - 4:12 PM EDT', completed: false },
          3,
          '4:12',
        ),
      ],
    };

    expect(gamesOf(body)).toEqual([
      {
        id: '1',
        date: Date.parse('2026-09-27T17:00Z'),
        away: { abbrev: 'LAC', score: 24 },
        home: { abbrev: 'BUF', score: 17 },
        state: 'in',
        label: 'Q3 4:12',
      },
    ]);
  });

  it('labels a completed game FINAL', () => {
    const body = {
      events: [
        event(
          '9',
          '2026-09-25T00:15Z',
          [team('9', 'home', '14'), team('1', 'away', '35')],
          { state: 'post', name: 'STATUS_FINAL', shortDetail: 'Final', completed: true },
          4,
          '0:00',
        ),
      ],
    };

    expect(gamesOf(body)[0]).toMatchObject({
      away: { abbrev: 'ATL', score: 35 },
      home: { abbrev: 'GB', score: 14 },
      state: 'post',
      label: 'FINAL',
    });
  });

  it('drops events it cannot read and scores a missing number as zero', () => {
    const body = {
      events: [
        event('2', '2026-09-27T17:00Z', [team('2', 'home', '17'), team('999', 'away', '24')]),
        event('3', 'yesterday-ish', [team('2', 'home', '17'), team('24', 'away', '24')]),
        event('4', '2026-09-27T17:00Z', [team('2', 'home'), team('24', 'away')]),
      ],
    };

    expect(gamesOf(body)).toEqual([
      {
        id: '4',
        date: Date.parse('2026-09-27T17:00Z'),
        away: { abbrev: 'LAC', score: 0 },
        home: { abbrev: 'BUF', score: 0 },
        state: 'pre',
        label: '9/27 - 1:00 PM EDT',
      },
    ]);
    expect(gamesOf(undefined)).toEqual([]);
    expect(gamesOf(null)).toEqual([]);
  });

  it('sorts events given out of order by kickoff date', () => {
    const body = {
      events: [
        event('late', '2026-09-28T00:20Z', [team('3', 'home'), team('12', 'away')]),
        event('early', '2026-09-27T17:00Z', [team('2', 'home'), team('24', 'away')]),
      ],
    };

    expect(gamesOf(body).map(game => game.id)).toEqual(['early', 'late']);
  });
});
