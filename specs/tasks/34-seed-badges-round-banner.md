# 34 - seed badges and round banner

## Deliverable

1. **Seeds** (`src/model/types.ts`): `PlayoffStakes.seeds?: Partial<Record<Side, number>>`.
2. **Stakes module** (new `src/espn/stakes.ts`): `playoffPeriodsOf`, `roundLabel`, `seedsOf` and `playoffOf` move here from
   `bracket.ts` (which re-exports `playoffOf` and `playoffPeriodsOf`), so `week.ts` can use them without a circular import.
   `export function stakesFor(info: LeagueInfo, entry: any, myTeamId: number): PlayoffStakes | undefined` adds each side's
   `teams[].playoffSeed`, seen from `myTeamId`, and omits `seeds` when ESPN gave none.
3. **Loaders**: `loadLiveSlate` and `buildWeek` set `slate.playoff` from `stakesFor`, so scoreboard tiles carry it too.
4. **UI** (new `src/ui/Seed.tsx`): `export function SeedBadge(props: { seed?: number; size?: number }): JSX.Element | null`
   (`data-seed`, `#n`) and `export function roundBannerText(playoff: PlayoffStakes): string`
   (`SEMIFINAL · #1 VS #5 · WIN OR GO HOME`, `… WINNER TAKES THE TITLE`, `CONSOLATION · PLAYING FOR PRIDE`; seeds only when
   both are known).
   - Matchup page: a gold banner (`data-round-banner`) above the scoreboard, and a seed badge by each team's name (wide)
     or owner (compact).
   - Scoreboard tiles: a seed badge before each team name and a round chip (`data-tile-round`) beside `MATCHUP ›`.

## Acceptance Check

`stakesFor` from either side, with partial or no seeds; banner text variants; a playoff matchup page shows one banner
and one badge per team at 390 and 1200 wide; a playoff week board marks every tile; regular-season markup has none of it.
