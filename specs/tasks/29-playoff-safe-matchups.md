# 29 - playoff-safe matchups: a bye or an eliminated team gets a page, not a crash

## Deliverable

In the fantasy playoffs ESPN gives a top seed's bye a schedule entry with a `home` side and no `away` side,
and a team knocked out of a league with no consolation games has no entry at all. Today
`buildSlate` (`src/espn/slate.ts`) and `loadLiveSlate` (`src/espn/load.ts`) read `m.away.teamId` unguarded,
so opening such a team's matchup page throws a `TypeError`, and a team with no entry lands on the
connection-error screen.

1. **Error type** (`src/espn/slate.ts`): `export class NoMatchupError extends Error` with
   `readonly teamId: number` and `readonly reason: 'bye' | 'out'`. Its message stays
   `'no matchup for team ' + teamId` so existing assertions still hold. `reason` is `'bye'` when the team's
   entry has no `away` side, `'out'` when the schedule has no entry for the team.
2. **`buildSlate`**: find the entry with optional chaining on both sides
   (`m?.home?.teamId === myTeamId || m?.away?.teamId === myTeamId`) and throw `NoMatchupError` for both cases.
3. **`loadLiveSlate`**: the same guarded lookup, throwing `NoMatchupError` before `buildSlate` or any
   summary fetch runs.
4. **Page** (new `src/ui/NoGamePage.tsx`): `export function NoGamePage(props: { reason: 'bye' | 'out'; teamName: string; subtitle: string; headerExtra?: ReactNode }): JSX.Element`.
   Same page chrome as `ScoreboardPage` (cream `#efe8d6`, logo, Lilita title, Silkscreen subtitle,
   header controls on the right). Root carries `data-no-game={reason}`. A bye reads title `Bye week`,
   body `<team> has a first-round bye and waits for the next round.`; out reads title `No game this week`,
   body `<team> has no matchup this week.` Both offer links to the scoreboard (`viewHref({ kind: 'scoreboard' })`).
5. **Wiring** (`src/App.tsx`): the matchup-page effect catches `NoMatchupError` into a new
   `noGame: { team: number; week: number; reason: 'bye' | 'out' } | null` state instead of `setError`; any
   other error still goes to `setError`. The effect clears `noGame` when it starts. When `team` and `week`
   match `noGame`, App renders `<GameTicker games={games} />` and `NoGamePage` in place of `Loading`.

Targets: `src/espn/slate.ts`, `src/espn/slate.test.ts`, `src/espn/load.ts`, `src/espn/load.test.ts`,
`src/ui/NoGamePage.tsx`, `src/ui/NoGamePage.test.tsx`, `src/App.tsx`.

## Interface Contract

- `export class NoMatchupError extends Error`
- `export function NoGamePage(props: { reason: 'bye' | 'out'; teamName: string; subtitle: string; headerExtra?: ReactNode }): JSX.Element`

## Constraints

- Existing tests stay byte-identical and pass; test files only grow.
- `week.ts` already skips entries without an `away` side on the scoreboard; leave it alone.
- No change to how a normal (two-sided) matchup loads, polls or renders.

## Out of Scope

- Two-week playoff rounds (this league's `matchupPeriods` are one week each through 17).
- Racing a bye team's roster for fun, showing byes on the scoreboard.

## Acceptance Check

New tests:
1. `buildSlate` on a league whose schedule holds `{ id: 9, home: { teamId: 1, ... } }` (no away) throws a
   `NoMatchupError` with `reason: 'bye'`; for a team absent from the schedule, `reason: 'out'`, message
   `no matchup for team N`.
2. `loadLiveSlate` with a fake fetch returning a bye-only schedule rejects with `NoMatchupError`
   (`reason: 'bye'`) and makes no summary request.
3. `renderToStaticMarkup(<NoGamePage reason="bye" .../>)` contains `data-no-game="bye"`, `Bye week` and the team
   name; `reason="out"` contains `No game this week`.

Run `pnpm test` and `pnpm typecheck`.
