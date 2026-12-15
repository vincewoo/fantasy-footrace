# 33 - playoff Coulda Been on the bracket

## Deliverable

Each finished title-bracket game names what its loser's best lineup would have scored.

1. **Score** (new `src/espn/playoffCoulda.ts`): `export function couldaFromWeek(info, week, schedule, season, teamIds): Record<number, number>`
   builds each team's slate for that week (events from ESPN's actuals, bench points) and takes `bestLineup` at t = 1;
   a team whose slate can't be built is left out. `export async function loadCoulda(info, week, teamIds, opts)` reads the week
   (and the season unless given).
2. **Bracket** (`src/espn/bracket.ts`): `BracketGame.coulda?: { teamId; value }`. `export function loserOf(game)`
   (title bracket, final, not a bye or tie). `export function withCoulda(bracket, cache, settings)` stamps from a
   `${week}:${teamId}` cache. `loadBracket(info, { coulda })` fills missing entries for one-week rounds, one week read
   per week and one shared season read, and never fails the bracket over it.
3. **Card** (`src/ui/BracketPage.tsx`): a pink footer `FINAL · COULDA BEEN x` / `y LEFT ON THE BENCH`, with a
   `COULDA WON` stamp when x beats the winner's score.
4. **App**: a `couldaRef` cache shared across bracket polls.

## Acceptance Check

Week 3 fixtures give every team a Coulda Been at or above its actual; `loadBracket` reads a finished week once and not
again from the cache; a failing week read still draws the bracket; markup tests for the footer and stamp.
