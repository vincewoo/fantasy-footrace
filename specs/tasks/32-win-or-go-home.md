# 32 - win-or-go-home finish: the loser's runners go down, the winners celebrate

## Deliverable

1. **Stakes** (`src/model/types.ts`, `src/espn/bracket.ts`, `src/espn/load.ts`): `Slate.playoff?: PlayoffStakes`
   (`{ round: string; stakes: 'advance' | 'title' | 'consolation' }`). `export function playoffOf(entry: any, settings: any): PlayoffStakes | undefined`
   reads a schedule entry: undefined for `NONE`/missing tier; `consolation` for any non-title tier; in the title bracket,
   the round label in the singular (`QUARTERFINAL`, `SEMIFINAL`, `CHAMPIONSHIP`) with `title` stakes in the last playoff
   period, else `advance` (`PLAYOFFS`/`advance` when the period list is unknown). `loadLiveSlate` sets it.
2. **Result** (`src/model/derive.ts`): `export function playoffFinish(slate: Slate, totals: Record<Side, number>): PlayoffResult | null`,
   null unless stakes are `advance`/`title` and the margin is at least 0.05.
3. **Runners** (`src/ui/Avatar.tsx`): optional `finish?: 'won' | 'lost'`. Lost: grayscale, `tumble` keyframe
   (trips and lies down), no name tag. Won: looping `victory` hop. Root carries `data-finish`.
4. **Card** (new `src/ui/PlayoffFinish.tsx`, `src/ui/Trophy.tsx` moved out of `BracketPage`): above the lanes once
   `t >= 1 && liveT >= 1`: round, `MOVING ON!` / `CHAMPIONS!` (trophy plus falling confetti), the winner, the loser's
   margin, and the loser's Coulda Been with points left on the bench (`· COULDA WON` when it beats the winner).
5. `global.css` gains `tumble`, `victory`, `fall`; the smoke test's keyframe count goes 80 -> 83.

## Acceptance Check

Finished title-bracket race: card, 9 `data-finish="lost"`, 9 `"won"`; a live race, a regular game and a consolation game show
none of it. `playoffOf` and `playoffFinish` unit tests; `loadLiveSlate` sets stakes from a title-bracket entry.
