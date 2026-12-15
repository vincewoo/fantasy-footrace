# Audit sheet - 34 seed badges and round banner

## Must not have changed
- Regular-season matchup and scoreboard markup (no banner, badges or chips).
- `playoffOf` and `playoffPeriodsOf` behaviour and their imports from `./bracket`.

## Failure modes this change invites
- Seeds swapped when the viewed team is the away side.
- A circular `week.ts` <-> `bracket.ts` import (the reason for `stakes.ts`).
- `buildWeek` building stakes from a bye entry (it already skips entries without an away side).
- Badges duplicating in the compact header (owner line) and the wide header (name line) at the same width.

## Real pass vs fake pass
- Real: `stakesFor` tested from both teams of one entry; tile seeds counted across a whole built week board.
