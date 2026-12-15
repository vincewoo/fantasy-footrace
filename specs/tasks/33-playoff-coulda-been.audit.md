# Audit sheet - 33 playoff Coulda Been

## Must not have changed
- Bracket order, open slots and champion; the existing bracket poll cost when no game is final (one call).

## Failure modes this change invites
- Re-reading finished weeks every minute (cache must be shared from App and keyed by week and team).
- Fetching the season once per week instead of once per load.
- A failed week read rejecting `loadBracket` and blanking the page.
- Stamping the winner, a bye, a tie or a consolation game.
- The stamp covering scores.

## Real pass vs fake pass
- Real: Coulda Been compared against the fixture's own `totalPointsLive`, and URL counts on a second load.
- Not verified: a real ESPN playoff week; only week 3 regular-season rosters stand in.
