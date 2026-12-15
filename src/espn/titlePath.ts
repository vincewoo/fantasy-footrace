import type { Bracket, BracketGame, BracketRound, BracketSide } from './bracket';

export type StepKind = 'won' | 'lost' | 'tied' | 'bye' | 'now' | 'next' | 'ahead';

// One round of a team's road to the title.
export interface PathStep {
  round: BracketRound;
  roundIndex: number;
  // The slot the team holds in that round: one of its games, or an open slot after them.
  slot: number;
  kind: StepKind;
  game?: BracketGame;
  opponent?: BracketSide;
  // For a round not drawn yet: who could come out of the other half and meet the team there.
  rivals?: { teamId: number; odds: number }[];
  // The team's chance, from now, to come out of this slot; undefined when nothing has been worked out.
  win?: number;
}

export interface TitlePath {
  team: BracketSide;
  steps: PathStep[];
  // False once the team has lost; a champion is alive.
  alive: boolean;
}

function sides(game: BracketGame): BracketSide[] {
  return game.away ? [game.home, game.away] : [game.home];
}

function chance(bracket: Bracket, roundIndex: number, slot: number, teamId: number): number | undefined {
  const row = bracket.slotOdds?.[roundIndex];
  if (!row) return undefined;
  return row[slot]?.find(o => o.teamId === teamId)?.odds ?? 0;
}

// The road one team has taken and has left: the games it played, then, while it's alive, the open slots
// its wins would carry it into, each with the teams that could be waiting there.
export function titlePath(bracket: Bracket, teamId: number): TitlePath | null {
  let team: BracketSide | undefined;
  const steps: PathStep[] = [];
  let slot: number | undefined;
  let alive = true;

  bracket.rounds.forEach((round, roundIndex) => {
    if (!alive) return;
    const found = round.games.findIndex(game => sides(game).some(side => side.teamId === teamId));
    if (found >= 0) {
      const game = round.games[found];
      const me = sides(game).find(side => side.teamId === teamId)!;
      const opponent = sides(game).find(side => side.teamId !== teamId);
      team = me;
      slot = found;
      let kind: StepKind;
      if (!game.away) kind = 'bye';
      else if (game.state === 'final') kind = me.won ? 'won' : opponent?.won ? 'lost' : 'tied';
      else kind = game.state === 'now' ? 'now' : 'next';
      if (kind === 'lost') alive = false;
      const win = kind === 'won' || kind === 'bye' ? 1 : kind === 'lost' ? 0 : chance(bracket, roundIndex, found, teamId);
      steps.push({ round, roundIndex, slot: found, kind, game, ...(opponent ? { opponent } : {}), ...(win !== undefined ? { win } : {}) });
      return;
    }
    if (slot === undefined) return;
    const next = Math.floor(slot / 2);
    // A drawn game in the team's next slot that doesn't have the team means it went out.
    if (next < round.games.length) {
      alive = false;
      return;
    }
    const sibling = slot % 2 === 0 ? slot + 1 : slot - 1;
    const rivals = (bracket.slotOdds?.[roundIndex - 1]?.[sibling] ?? []).filter(o => o.teamId !== teamId);
    const win = chance(bracket, roundIndex, next, teamId);
    steps.push({ round, roundIndex, slot: next, kind: 'ahead', rivals, ...(win !== undefined ? { win } : {}) });
    slot = next;
  });

  return team ? { team, steps, alive } : null;
}
