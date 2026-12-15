# 30 - playoff bracket page: seeds, rounds, live scores and the champion

## Deliverable

A new `#bracket` view that draws the league's playoff bracket from ESPN's schedule.

1. **Data** (new `src/espn/bracket.ts`). ESPN schedule entries carry `matchupPeriodId`, `playoffTierType`
   (`'NONE'` in the regular season, `'WINNERS_BRACKET'` for the title bracket, `'WINNERS_CONSOLATION_LADDER'`
   / `'LOSERS_CONSOLATION_LADDER'` for placement and consolation games), `winner` (`'HOME' | 'AWAY' | 'TIE' | 'UNDECIDED'`),
   and per side `teamId`, `totalPoints`, `totalPointsLive`. A bye is an entry with no `away`. `mSettings` gives
   `settings.scheduleSettings.matchupPeriodCount` (regular-season periods) and `matchupPeriods` (`{ "15": [15] }`);
   `mTeam` gives `teams[].playoffSeed`.
   - `export function playoffPeriodsOf(settings: any): number[]`: the `matchupPeriods` keys above
     `matchupPeriodCount`, ascending; `[]` when either is missing.
   - `export function buildBracket(info: LeagueInfo, schedule: any[]): Bracket`: rounds are the union of
     `playoffPeriodsOf(info.raw.settings)` and the periods of `WINNERS_BRACKET` entries, ascending. Each round's
     `games` are its winners-bracket entries whose home team the league knows, sorted by best seed then id; `open`
     counts slots ESPN has not filled yet (round 0: 0; later rounds: `ceil((prev.games + prev.open) / 2) - games`,
     never negative). Labels from the last round back: `CHAMPIONSHIP`, `SEMIFINALS`, `QUARTERFINALS`, then
     `ROUND n`. Every other non-`NONE` entry goes to `consolation`, grouped by period. A game's `state` is `final`
     once `winner` is decided or its period is before `info.week`, `now` in `info.week`, `pre` after. A side's
     `score` is `totalPoints` once decided, otherwise `totalPointsLive ?? totalPoints ?? 0`. `champion` is the
     winning side of the decided last-round winners-bracket game.
   - `export async function loadBracket(info: LeagueInfo, opts?: { fetchImpl?: typeof fetch }): Promise<Bracket>`:
     one `fetchLeague(['mMatchupScore', 'mLiveScoring'])` filtered to the playoff periods (no filter when there are none).
2. **Page** (new `src/ui/BracketPage.tsx`): `export function BracketPage(props: { bracket: Bracket; subtitle: string; headerExtra?: ReactNode }): JSX.Element`.
   Same chrome as the scoreboard; an LCD status bar (current round, champion, or `BRACKET SETS AFTER WEEK n`); one column
   per round, games as cards (`data-bracket-game={id}`) with seed, team, owner and score, the winner highlighted and the
   loser dimmed, a bye card reading `BYE`, open slots as dashed `TBD` cards, a `WATCH` link to `matchupHref(home)` for
   `now` games; a champion card with a trophy at the end; consolation games below.
3. **Route and nav**: `View` gains `{ kind: 'bracket' }` (`#bracket`); `HeaderControls` gets a `BRACKET` link.
4. **Wiring** (`src/App.tsx`): while the bracket is open, load it and re-read it every 60 s; the scoreboard board, the
   matchup slate and their polls do not run for it.

Targets: `src/espn/bracket.ts`, `src/espn/bracket.test.ts`, `src/ui/BracketPage.tsx`, `src/ui/BracketPage.test.tsx`,
`src/ui/route.ts`, `src/ui/route.test.ts`, `src/ui/Connect.tsx`, `src/App.tsx`.

## Interface Contract

- `export function playoffPeriodsOf(settings: any): number[]`
- `export function buildBracket(info: LeagueInfo, schedule: any[]): Bracket`
- `export async function loadBracket(info: LeagueInfo, opts?: { fetchImpl?: typeof fetch }): Promise<Bracket>`
- `export function BracketPage(props: BracketPageProps): JSX.Element`

## Constraints

- Existing tests stay byte-identical; test files only grow. No new dependencies, inline styles only.
- Scoreboard, Monday night and matchup pages unchanged.

## Out of Scope

- Title odds, two-week rounds, highlighting the viewer's own team, bracket replays of past seasons.

## Acceptance Check

1. `playoffPeriodsOf` on `{ scheduleSettings: { matchupPeriodCount: 14, matchupPeriods: {1:[1],...,17:[17]} } }` is `[15, 16, 17]`; on the
   week 3 fixture settings (no count) it is `[]`.
2. A hand-built 6-team bracket in period 15 (byes for seeds 1 and 2, games 3v6 and 4v5) gives rounds
   `QUARTERFINALS`/`SEMIFINALS`/`CHAMPIONSHIP` with 4, 0+2 open, 0+1 open entries; scores and `won` read from `winner`;
   a consolation entry lands in `consolation`; a decided week 17 final names the champion.
3. `loadBracket` makes one league call with `X-Fantasy-Filter` naming the playoff periods.
4. `renderToStaticMarkup(<BracketPage .../>)` shows the round labels, `BYE`, `TBD`, `WATCH` with `#team/N` for a `now` game,
   and the champion's name when there is one; with no rounds filled it says the bracket sets after the last regular week.
5. `parseView('#bracket')` is `{ kind: 'bracket' }` and `viewHref` round-trips.

Run `pnpm test` and `pnpm typecheck`.
