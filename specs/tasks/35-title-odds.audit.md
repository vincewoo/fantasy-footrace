# Audit sheet - 35 title odds

## Must not have changed
- Bracket order, open slots, Coulda Been stamps; the request count of `loadBracket` without a `form` holder.

## Failure modes this change invites
- Odds that don't sum to 1 (lost probability mass in TBD slots or byes).
- Using ESPN's live chance for a game that hasn't started or is already final.
- A finished week's `totalPoints` of 0 for an unplayed week dragging a team's mean down.
- Re-reading the regular season every minute.
- Bars scaled to the leader, which makes a 39% favourite look like a lock.

## Real pass vs fake pass
- Real: exact odds for a hand-computable bracket, plus a sum-to-1 check and a strong-team closed form.
- Not verified: ESPN's real `winProbability` during a playoff game, and how well regular-season means predict playoff weeks.
