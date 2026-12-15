# Audit sheet - 29 playoff-safe matchups

## Must not have changed

- The two-sided matchup path: `buildSlate` output for the week 3 fixture, `loadLiveSlate` request order, polling.
- The `'no matchup for team N'` message (an existing test asserts it).
- `week.ts`, `live.ts`, every page component other than the new `NoGamePage`.

## Failure modes this change invites

- Guarding `find` but still reading `matchup.away.teamId` on the next line (the bye entry is *found*, then crashes).
- `loadLiveSlate` fetching D/ST summaries or the season before discovering the bye (wasted calls, or a crash in
  `dstStarters` iterating an undefined side).
- App routing every error into `noGame`, hiding real connection errors; or `noGame` leaking to another team/week
  because it is not keyed by both.
- `noGame` never cleared, so switching weeks keeps showing a stale bye page.

## Real pass vs fake pass

- Real: a test schedule with a *found* bye entry (home only) for the requested team, not just a missing team.
- Fake: only testing the absent-team case, which the old code already threw on.

## Prior art

- `week.ts` `buildWeek` already does `if (!entry?.home || !entry?.away) continue;`.
- `live.ts` `espnWinOf`/`benchPointsOf` already use `m?.home?.teamId` guards.
