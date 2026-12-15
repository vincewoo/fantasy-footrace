# 35 - title odds on the bracket

## Deliverable

1. **Model** (new `src/espn/titleOdds.ts`):
   - `export function formOf(schedule: any[], regularPeriods: number): TeamForm`: each team's mean `totalPoints` over its decided
     regular-season weeks, and one league-wide spread pooled from every team's deviations (25 when fewer than 8 degrees of
     freedom). Undecided weeks, zero scores and playoff periods are ignored.
   - `export function beats(form: TeamForm | undefined, a: number, b: number): number`: `Φ((μa − μb) / (σ√2))`, 0.5 when either
     team is unknown.
   - `export function titleOdds(bracket: Bracket, form: TeamForm | undefined): { teamId: number; odds: number }[]`: carries each
     slot's winner distribution round by round. A final game is certain (a tie splits), a game in progress uses ESPN's
     `winProbability` for the home side, and anything unplayed uses `beats`. A TBD slot is the winner of the two slots that
     feed it. Result sorted highest first; a crowned champion is `[{ champion, 1 }]`; empty before the bracket is set.
2. **Bracket** (`src/espn/bracket.ts`): `BracketGame.homeWin` (ESPN's live chance, `now` games only); `Bracket.titleOdds`.
   `loadBracket(info, { form })` reads the regular season (one filtered `mMatchupScore` call) only when handed a `form`
   holder, keeps it there, and still gives odds without it.
3. **Page** (`src/ui/BracketPage.tsx`): a `Title odds` panel under the bracket (seed, name, an absolute 0-100% bar, the odds),
   `FAVORITE: <TEAM> n%` on the uncrowned champion card, both hidden once there is a champion.
   `export function oddsLabel(odds: number): string` never shows 0% or 100% for a team that hasn't won (`<1%`, `>99%`).
4. **App**: a `formRef` holder shared across bracket polls.

## Acceptance Check

Coin-flip six-team bracket with byes gives 25/25/12.5×4; ESPN's live chance flows through; a strong team's odds equal
`beats²`; knocked-out teams drop; a champion is 100%; the regular season is read once; a failed read still gives odds.
