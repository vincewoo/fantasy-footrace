# 28 - weekly NFL game ticker: scrolling scores and clocks, stoppable and hand-scrollable

## Deliverable

Add a ticker bar showing every NFL game of the week, in chronological order (earliest kickoff first),
each reduced to its scores and game clock. It scrolls by on its own; the user can stop it with a button
and can scroll it by hand.

1. **Data** (`src/espn/scoreboard.ts`). ESPN's scoreboard payload (`fetchScoreboard`, already read by
   `src/App.tsx`) lists `events[]`, each with an ISO `date` such as `"2026-09-27T17:00Z"` and
   `competitions[0]` holding `competitors[]` (`{ homeAway: 'home'|'away', score: '24', team: { id } }`) and
   `status` (parsed by the existing `statusOf`, shape `GameStatus`). Add:
   - `export interface TickerGame { id: string; date: number; away: { abbrev: string; score: number }; home: { abbrev: string; score: number }; state: GameStatus['state']; label: string }`
   - `export function gamesOf(scoreboard: any): TickerGame[]`: one entry per event that has both a home and an
     away competitor with a team id `proTeamById` knows, an ISO `date` parsed with `Date.parse`, and a status.
     `abbrev` comes from `proTeamById(id).abbrev` (skip the event if it throws, like `statusesByTeam`);
     `score` is `Number(score) || 0`. `label` is `gameLabel(status)` when that is non-null, otherwise the
     status's `shortDetail` (the kickoff text for a game that has not started, e.g. `9/27 - 1:00 PM EDT`).
     Sorted by `date` ascending, stable for equal dates (ESPN's order).
2. **Component** (new file `src/ui/GameTicker.tsx`):
   - `export function GameTicker({ games }: { games: TickerGame[] }): JSX.Element | null`: returns `null`
     when `games` is empty.
   - Root `<div data-game-ticker>` styled like the app's LCD panel (dark green `#253021` with the scanline
     background, `2px solid #1c1a22` border, `#cdef8a` text, `Silkscreen` 10px), containing a toggle
     `<button data-ticker-toggle aria-pressed={paused}>` labelled `PAUSE` while scrolling and `PLAY` while paused,
     and a track `<div data-ticker-track>` with `overflow-x: auto`, `white-space: nowrap`, holding one
     `<div data-ticker-game={game.id}>` per game, in the order given.
   - Item text: a game that has started or finished reads `AWY 24  HME 17  Q3 4:12` (away team first, then home,
     each as abbreviation plus score, then `label`); the winning side's score is bold once `state === 'post'`.
     A game with `state === 'pre'` reads `AWY @ HME  9/27 - 1:00 PM EDT` with no scores. Items are separated by a
     visible divider.
   - `export function tickerStep(scrollLeft: number, dtMs: number, maxScroll: number, pxPerSec?: number): number`:
     pure; returns `scrollLeft + pxPerSec * dtMs / 1000` (default `pxPerSec` 30), and returns `0` once the result would
     reach or pass `maxScroll` (the track wraps to the start), and returns `0` when `maxScroll <= 0`.
   - Auto-scroll runs a `requestAnimationFrame` loop that sets the track's `scrollLeft` from `tickerStep`
     while not paused, using the real elapsed time between frames. The loop is cancelled on unmount and
     while paused.
   - Pausing: the toggle flips paused. Any of `onWheel`, `onTouchStart`, `onPointerDown` or `onKeyDown` on the track
     also sets paused true (the user took over), and only the toggle resumes it. Start paused when
     `window.matchMedia('(prefers-reduced-motion: reduce)').matches`; guard every `window`/`matchMedia` use so
     server rendering (`renderToStaticMarkup`) does not throw.
3. **Wiring** (`src/App.tsx`). Keep the games in state beside `statuses`: `const [games, setGames] = useState<TickerGame[]>([])`,
   set with `gamesOf(scoreboard)` at each of the three places `setStatuses(statusesByTeam(...))` is called, reset
   to `[]` wherever `setStatuses({})` is called, and render `<GameTicker games={games} />` as the first element above
   whichever page App renders (Scoreboard, Monday night and matchup page, live and replay). Replay never fetches the
   scoreboard, so `games` stays empty and no ticker shows there; that is intended. Do not change anything else in App.

Targets:

- `src/espn/scoreboard.ts`
- `src/espn/scoreboard.test.ts`
- `src/ui/GameTicker.tsx`
- `src/ui/GameTicker.test.tsx`
- `src/App.tsx`

## Interface Contract

- `export interface TickerGame { id: string; date: number; away: { abbrev: string; score: number }; home: { abbrev: string; score: number }; state: GameStatus['state']; label: string }`
- `export function gamesOf(scoreboard: any): TickerGame[]`
- `export function GameTicker({ games }: { games: TickerGame[] }): JSX.Element | null`
- `export function tickerStep(scrollLeft: number, dtMs: number, maxScroll: number, pxPerSec?: number): number`

## Constraints

- Existing tests stay byte-identical; `src/espn/scoreboard.test.ts` currently has `21` top-level `it(`/`it('`
  blocks on `main` and must only grow. `GameTicker.test.tsx` is a new file.
- No new dependencies and no CSS files: inline styles like the rest of the app. A `@keyframes` block is not
  needed; the scrolling is the rAF loop.
- `statusesByTeam`, `gameLabel`, `withGameStatus` and `fetchScoreboard` are unchanged. Page components
  (`ScoreboardPage`, `MatchupPage`, `MnfPage`) are not modified.

## Out of Scope

- Ticker for replay weeks, tap-through links, betting lines, team logos, game filters, and a second row for
  fantasy-relevant games.

## Acceptance Check

Baseline on `main`: `git show main:src/espn/scoreboard.ts | grep -c gamesOf` prints `0`; `git show main:src/App.tsx | grep -c GameTicker`
prints `0`. `src/espn/fixtures/scoreboard-week3-sun-am.json` has 16 events, the first three all kick off `2026-09-27T17:00Z`
and are `pre` with `shortDetail` `9/27 - 1:00 PM EDT`.

New tests assert:

1. `gamesOf(fixture)` returns 16 games, non-decreasing `date`, each with two known abbreviations, the first being
   the first fixture event, `state` `'pre'`, and `label` `'9/27 - 1:00 PM EDT'`.
2. `gamesOf` on a hand-built payload with one `in` game (period 3, clock `4:12`, scores `'24'`/`'17'`) gives a label
   `Q3 4:12` and scores 24/17; one `post` completed game labels `FINAL`; a payload with an event whose team id is
   unknown, and `gamesOf(undefined)`, drop/return `[]` without throwing; two events given out of order come back
   sorted by date.
3. `renderToStaticMarkup(<GameTicker games={[]} />)` is the empty string; with games, the markup contains one
   `data-ticker-game` per game in the given order, the text `Q3 4:12`, `@` for a pre game, the toggle labelled `PAUSE`,
   and no throw when `window` is undefined (the vitest node environment).
4. `tickerStep(0, 1000, 500)` is `30`; `tickerStep(490, 1000, 500)` is `0`; `tickerStep(10, 500, 0)` is `0`; a custom
   `pxPerSec` is honored.

Run `pnpm test` and `pnpm typecheck`.
