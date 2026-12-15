# 31 - bracket branches: each game sits beside the game it meets next, joined by bracket lines

## Deliverable

Brief 30 sorted each round by best seed, so the two games that feed one semifinal were not next to each other
(1's bye sat beside 2's bye) and nothing showed which way a winner went.

1. **Order** (`src/espn/bracket.ts`): `export function seedOrder(size: number): number[]` gives the standard
   bracket seat order for a power-of-two field (`[1, 8, 4, 5, 2, 7, 3, 6]` for 8). The first round sorts by
   the best seat of its teams in `seedOrder(next power of two >= teams in the round)`, a bye standing in for the
   missing seed. Each later round sorts by the earliest position its teams held in the round before, so ESPN's
   listing order never matters and the bracket follows the real results. Ties fall back to best seed, then id.
   Consolation keeps its best-seed order.
2. **Layout** (`src/ui/BracketPage.tsx`): every card in a round gets an equal share of the column's height
   (`data-bracket-slot`), so a card sits level with the middle of the two cards that feed it. Lines run from each
   card's right edge to the middle of the gap, a vertical line joins each pair (`data-bracket-join`), and a
   later round's card and the champion card take a line in from the left.

Targets: `src/espn/bracket.ts`, `src/espn/bracket.test.ts`, `src/ui/BracketPage.tsx`.

## Interface Contract

- `export function seedOrder(size: number): number[]`

## Acceptance Check

- `seedOrder(8)` is `[1, 8, 4, 5, 2, 7, 3, 6]`.
- Six-team round one orders `1 bye, 4 v 5, 2 bye, 3 v 6`; an eight-team field orders `1 v 8, 4 v 5, 2 v 7, 3 v 6`;
  semifinals listed out of order by ESPN come back as `1 v 5` then `2 v 3`.
- Run `pnpm test` and `pnpm typecheck`.
