# 37 - consolation ladders and Loser's Lounge odds

## Deliverable

1. **Model** (new `src/espn/ladder.ts`): `buildLadders(rounds, games)` lays out ESPN's `WINNERS_CONSOLATION_LADDER` and
   `LOSERS_CONSOLATION_LADDER` as ESPN shows them, a round per playoff week to the last. Each round after the first sends
   the winners of neighbouring games to meet, then their losers (GmC1/GmC2 → W to GmC3, L to GmC4 → GmC5/GmC6). Title-bracket
   losers enter the winner's ladder the week after they go out, at the top (semifinal losers play for third). Drawn games
   go to the slot both their teams could reach; unfilled slots name their feeds. `loungeOdds(ladders, form)`: each team's
   chance of losing the consolation ladder's last bottom game, run through the ladder like the title odds.
2. **Bracket**: `Bracket.ladders`, `Bracket.loungeOdds`.
3. **Page**: both ladders in week columns with `TBD · ROUND n · WEEK w` heads, routing under each game, the lounge game
   marked `LOSER TO THE LOUNGE`, a `Loser's Lounge odds` panel, and the team once it's settled.

## Acceptance Check

The 12-team league's week-15 shape builds GmC1–GmC6 and GmP1–GmP5 with ESPN's routing; drawn round-two games land in
their slots; four coin-flip teams are 25% each; a finished lounge game names its loser at 100%.
