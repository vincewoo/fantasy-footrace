export type Side = 'me' | 'opp';

export type Pos = 'QB' | 'RB' | 'WR' | 'TE' | 'K' | 'DST' | 'DP';

export type EventKind =
  | 'pass'
  | 'passTD'
  | 'int'
  | 'rush'
  | 'rushTD'
  | 'catch'
  | 'recTD'
  | 'fumble'
  | 'fg'
  | 'xp'
  | 'sack'
  | 'dint'
  | 'fumrec'
  | 'dtd'
  | 'injury';

export type Hair = 'bald' | 'buzz' | 'short' | 'fade' | 'curly' | 'afro' | 'locs' | 'long' | 'bun' | 'helmet';

export type Beard = 'none' | 'stubble' | 'mustache' | 'goatee' | 'full';

export interface TeamColors {
  c1: string;
  c2: string;
  numC?: string;
}

export interface Player {
  id: string;
  name: string;
  last: string;
  tag?: string;
  pos: Pos;
  team: string;
  num: number | 'D';
  proj: number;
  skin: number;
  sc?: string;
  hair: Hair;
  hc?: string;
  beard?: Beard;
  band?: string;
  // ESPN injury designation other than ACTIVE/NORMAL; absent means healthy.
  injured?: boolean;
  window: [number, number];
}

export interface Lane {
  slot: string;
  me: Player;
  opp: Player;
}

// A benched player and their points so far this week, once ESPN has scored them.
export interface BenchSeat {
  player: Player;
  pts?: number;
}

export interface FantasyTeam {
  name: string;
  owner: string;
}

export interface PlayEvent {
  id: number;
  t: number;
  side: Side;
  lane: number;
  kind: EventKind;
  yds: number;
  pts: number;
  text: string;
}

export interface Slate {
  me: FantasyTeam;
  opp: FantasyTeam;
  lanes: Lane[];
  // Bench players (not IR) for each side; they sit out the race.
  bench?: Record<Side, BenchSeat[]>;
  events: PlayEvent[];
  // ESPN's own matchup win probability for "me" (0..1), one reading per poll at the slate time it was read.
  odds?: { t: number; me: number }[];
  // Set for a fantasy playoff game: its round, and whether the loser goes home or the winner takes the title.
  playoff?: PlayoffStakes;
  teamColors: Record<string, TeamColors>;
  clockLabel(t: number): string;
  statusLabel(p: Player, t: number): string;
  axis: { label: string; t: number }[];
}

export interface PlayoffStakes {
  round: string;
  stakes: 'advance' | 'title' | 'consolation';
  // Each side's playoff seed, where ESPN gives one.
  seeds?: Partial<Record<Side, number>>;
}
