import { bestLineup, snapshotAt } from '../model/derive';
import { fetchSeason } from './client';
import { benchPointsOf, eventsFromPoll, readPoll, withBenchPoints, withEvents } from './live';
import type { LeagueInfo } from './load';
import { buildSlate } from './slate';
import { fetchMatchups, scheduleOf } from './week';

// The Coulda Been score (hindsight-best lineup) each team in teamIds posted in one finished NFL week,
// read from that week's rosters and box scores. A team whose slate can't be built is left out.
export function couldaFromWeek(
  info: LeagueInfo,
  week: number,
  schedule: any[],
  season: unknown,
  teamIds: number[],
): Record<number, number> {
  const out: Record<number, number> = {};
  for (const teamId of teamIds) {
    try {
      const base = buildSlate({ ...info.raw, scoringPeriodId: week, schedule }, season, teamId, { timeZone: 'UTC' });
      const cur = readPoll(schedule, teamId, week);
      const slate = withBenchPoints(withEvents(base, eventsFromPoll(base, null, cur, 1, 1)), benchPointsOf(schedule, teamId, week));
      const value = bestLineup(slate, snapshotAt(slate, 1), 'me', 1);
      if (value !== undefined) out[teamId] = value;
    } catch {
      // no roster for this team that week: it simply gets no Coulda Been
    }
  }
  return out;
}

export async function loadCoulda(
  info: LeagueInfo,
  week: number,
  teamIds: number[],
  opts: { fetchImpl?: typeof fetch; season?: unknown } = {},
): Promise<Record<number, number>> {
  const [matchup, season] = await Promise.all([
    fetchMatchups(week, opts.fetchImpl),
    opts.season !== undefined ? opts.season : fetchSeason(['proTeamSchedules_wl'], { fetchImpl: opts.fetchImpl }),
  ]);
  return couldaFromWeek(info, week, scheduleOf(matchup), season, teamIds);
}
