# Audit sheet - 30 playoff bracket

## Must not have changed

- Scoreboard, Monday night and matchup loading, polling and markup; the week selector's behaviour on those views.
- Existing route tests (`#`, `#mnf`, `#team/N`).

## Failure modes this change invites

- Reading `entry.away.teamId` on a bye (the exact crash brief 29 fixed).
- Using `totalPointsLive` for a finished game (ESPN can zero or drop it) instead of `totalPoints`.
- Treating a `'TIE'` winner as undecided forever, or as a home win.
- Opening the bracket still loading the week board and running the 15 s matchup poll in the background; or a
  stale `liveRef` from the last matchup page polling while the bracket is open.
- Bracket poll interval left running after leaving the view.
- Consolation (`LOSERS_CONSOLATION_LADDER`) or the 3rd-place game drawn inside the title bracket.
- Placeholder math going negative or NaN when a round is empty.

## Real pass vs fake pass

- Real: the 6-team test with byes asserts per-round game counts *and* open slots, plus the champion.
- Fake: tests that only render an empty bracket, or never include a bye entry.
- The real ESPN playoff payload was not available offline: `playoffSeed`, `matchupPeriodCount` and tier names follow
  the community `espn-api` library. Say so, and check the live page once it is deployed.

## Prior art

- `fetchMatchups` in `src/espn/week.ts` (league fetch with `X-Fantasy-Filter`); `ScoreboardPage` chrome and `LCD_PANEL`.
