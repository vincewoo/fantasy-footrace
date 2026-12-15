# 36 - path to the title

## Deliverable

1. **Model** (`src/espn/titleOdds.ts`): `export function slotOdds(bracket, form): Odds[][]` — every slot's winner
   distribution, round by round (games first, then open slots), ranked highest first. `titleOdds` is now the last row's
   only slot. `loadBracket` stores it on `Bracket.slotOdds`.
2. **Path** (new `src/espn/titlePath.ts`): `titlePath(bracket, teamId): TitlePath | null` walks the team's rounds:
   `bye`, `won`, `lost`, `tied`, `now`, `next` for drawn games, then while it's alive an `ahead` step per undrawn round,
   with the `rivals` who could come out of the other half of that slot and `win`, the team's chance to come out of the
   slot (from `slotOdds`; left out without it). A lost game ends the walk; `null` for a team not in the bracket.
3. **Page** (`src/ui/BracketPage.tsx`): tapping a team (a bracket row or a title-odds row; Enter/Space too) traces it, and
   tapping it again clears. Its cards and open slots get a blue outline, its lines (in, join, out, into the trophy) turn
   blue, its row is tinted and everything else in the bracket fades. A `<team>: path to the title` panel above the odds
   lists each round: `BEAT`, `LOST TO … · COULDA BEEN x` (when its bench was the loser's), `FIRST-ROUND BYE`,
   `PLAYING … · WIN n%`, `VS … · WIN n%`, `VS #2 A (55%) OR #3 B (45%) · WIN n%`; the header shows `TITLE n%`,
   `ELIMINATED` or `CHAMPIONS`, with a CLEAR button. `initialTeam` prop starts a trace. Status bar: `TAP A TEAM TO TRACE ITS PATH`.

## Acceptance Check

Paths for a live quarterfinalist, a bye team, a winner, a loser and an unknown team; chances agree with `slotOdds`;
the page marks exactly the path's cards and lines, fades the rest, and shows each round's own score.
