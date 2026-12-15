import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { Bracket, BracketSide } from '../espn/bracket';
import { BracketPage } from './BracketPage';

const team = (teamId: number, score = 0, won = false): BracketSide => ({
  teamId,
  name: `Team ${teamId}`,
  owner: `owner${teamId}`,
  seed: teamId,
  score,
  won,
});

const live: Bracket = {
  currentPeriod: 15,
  lastRegularWeek: 14,
  rounds: [
    {
      period: 15,
      weeks: [15],
      label: 'QUARTERFINALS',
      open: 0,
      games: [
        { id: 100, period: 15, tier: 'WINNERS_BRACKET', state: 'now', home: team(1) },
        { id: 102, period: 15, tier: 'WINNERS_BRACKET', state: 'now', home: team(3, 80.04), away: team(6, 12) },
      ],
    },
    { period: 16, weeks: [16], label: 'SEMIFINALS', open: 2, games: [] },
    { period: 17, weeks: [17], label: 'CHAMPIONSHIP', open: 1, games: [] },
  ],
  consolation: [
    {
      period: 15,
      weeks: [15],
      label: 'CONSOLATION',
      open: 0,
      games: [{ id: 104, period: 15, tier: 'LOSERS_CONSOLATION_LADDER', state: 'now', home: team(7, 40), away: team(8, 41) }],
    },
  ],
};

const html = (bracket: Bracket) => renderToStaticMarkup(<BracketPage bracket={bracket} subtitle="LEAGUE · PLAYOFFS" />);

it('draws every round, the bye, the open slots and a link into each live game', () => {
  const out = html(live);

  for (const label of ['QUARTERFINALS', 'SEMIFINALS', 'CHAMPIONSHIP']) expect(out).toContain(label);
  expect(out).toContain('QUARTERFINALS · WEEK 15');
  expect(out).toContain('BYE');
  expect(out.match(/data-bracket-open/g)).toHaveLength(3);
  expect(out).toContain('href="#team/3"');
  expect(out).toContain('LIVE · WATCH');
  expect(out).not.toContain('href="#team/1"');
  expect(out).toContain('80.0');
  expect(out).toContain('TO BE CROWNED');
  expect(out).toContain('data-bracket-consolation');
  expect(out).toContain('Team 8');
});

it('crowns the champion and marks the winners', () => {
  const final = team(3, 140.2, true);
  const done: Bracket = {
    ...live,
    currentPeriod: 17,
    consolation: [],
    champion: final,
    rounds: [
      ...live.rounds.slice(0, 2),
      { period: 17, weeks: [17], label: 'CHAMPIONSHIP', open: 0, games: [{ id: 300, period: 17, tier: 'WINNERS_BRACKET', state: 'final', home: team(1, 101.3), away: final }] },
    ],
  };
  const out = html(done);

  expect(out).toContain('data-bracket-champion="3"');
  expect(out).toContain('CHAMPIONS: TEAM 3');
  expect(out).toContain('data-won="true"');
  expect(out).toContain('FINAL');
  expect(out).not.toContain('data-bracket-consolation');
});

it('says when the bracket sets before the playoffs start', () => {
  const out = html({ currentPeriod: 12, lastRegularWeek: 14, consolation: [], rounds: live.rounds.map(r => ({ ...r, games: [], open: 0 })) });

  expect(out).toContain('data-bracket-empty');
  expect(out).toContain('The bracket sets after week 14.');
  expect(out).toContain('REGULAR SEASON');
});

it('stamps a loser with what its bench held, and COULDA WON when that beats the winner', () => {
  const game = (id: number, coulda: number) => ({
    id,
    period: 15,
    tier: 'WINNERS_BRACKET',
    state: 'final' as const,
    home: team(3, 120.5, true),
    away: team(6, 99.1),
    coulda: { teamId: 6, value: coulda },
  });
  const bracket = (coulda: number): Bracket => ({ ...live, rounds: [{ ...live.rounds[0], games: [game(102, coulda)] }, ...live.rounds.slice(1)] });

  const close = html(bracket(110));
  expect(close).toContain('data-bracket-coulda="6"');
  expect(close).toContain('FINAL · COULDA BEEN 110.0');
  expect(close).toContain('10.9 LEFT ON THE BENCH');
  expect(close).not.toContain('data-coulda-won');

  const ouch = html(bracket(131.2));
  expect(ouch).toContain('data-coulda-won');
  expect(ouch).toContain('COULDA WON');
});

it('lists every live team’s title odds and names the favourite', () => {
  const out = html({
    ...live,
    titleOdds: [
      { teamId: 1, odds: 0.41 },
      { teamId: 3, odds: 0.3 },
      { teamId: 6, odds: 0.004 },
    ],
  });

  expect(out).toContain('data-title-odds');
  expect(out.match(/data-title-odds-team=/g)).toHaveLength(3);
  expect(out).toContain('>41%<');
  expect(out).toContain('>&lt;1%<');
  expect(out).toContain('data-title-favorite="1"');
  expect(out).toContain('FAVORITE: TEAM 1 41%');
});

it('hides the odds once there is a champion or nothing to compare', () => {
  expect(html({ ...live, titleOdds: [{ teamId: 1, odds: 1 }], champion: team(1, 100, true) })).not.toContain('data-title-odds');
  expect(html(live)).not.toContain('data-title-odds');
});

it('never rounds a live chance to 0% or 100%', async () => {
  const { oddsLabel } = await import('./BracketPage');
  expect([1, 0.999, 0.5, 0.004, 0.0451].map(oddsLabel)).toEqual(['100%', '>99%', '50%', '<1%', '5%']);
});

const traced: Bracket = {
  ...live,
  slotOdds: [
    [[{ teamId: 1, odds: 1 }], [{ teamId: 3, odds: 0.9 }, { teamId: 6, odds: 0.1 }]],
    [[{ teamId: 1, odds: 0.6 }, { teamId: 3, odds: 0.3 }, { teamId: 6, odds: 0.1 }]],
    [],
  ],
};

it('traces a picked team: its cards and lines on the path, the rest faded, and the walk below', () => {
  const out = renderToStaticMarkup(<BracketPage bracket={traced} subtitle="LEAGUE · PLAYOFFS" initialTeam={3} />);

  expect(out).toContain('data-title-path="3"');
  // Its live quarterfinal and the open slots it would reach.
  expect(out.match(/data-on-path="true"/g)).toHaveLength(3);
  expect(out).toMatch(/data-bracket-game="102" data-on-path="true"/);
  expect(out).toMatch(/data-bracket-side="3"[^>]*data-picked="true"/);
  expect(out).toContain('opacity:0.35');
  expect(out.match(/data-path-line="out"/g)).toHaveLength(3);
  expect(out.match(/data-path-line="in"/g)).toHaveLength(3);
  expect(out).toContain('PLAYING #6 TEAM 6 · 80.0–12.0 · WIN 90%');
  expect(out).toContain('VS #1 TEAM 1 (100%) · WIN 30%');
  expect(out).toContain('data-title-path-clear');
  expect(out).toContain('TAP A TEAM TO TRACE ITS PATH');
});

it('names a beaten team’s loss and its bench, and lights a champion’s road to the trophy', () => {
  const done: Bracket = {
    currentPeriod: 16,
    lastRegularWeek: 14,
    champion: team(2, 120, true),
    rounds: [
      {
        period: 15,
        weeks: [15],
        label: 'SEMIFINALS',
        open: 0,
        games: [
          { id: 1, period: 15, tier: 'WINNERS_BRACKET', state: 'final', home: team(1, 100), away: team(4, 110.5, true), coulda: { teamId: 1, value: 131.2 } },
          { id: 2, period: 15, tier: 'WINNERS_BRACKET', state: 'final', home: team(2, 130, true), away: team(3, 90) },
        ],
      },
      { period: 16, weeks: [16], label: 'CHAMPIONSHIP', open: 0, games: [{ id: 3, period: 16, tier: 'WINNERS_BRACKET', state: 'final', home: team(4, 99), away: team(2, 120, true) }] },
    ],
    consolation: [],
  };

  const lost = renderToStaticMarkup(<BracketPage bracket={done} subtitle="" initialTeam={1} />);
  expect(lost).toContain('LOST TO #4 TEAM 4 · 100.0–110.5 · COULDA BEEN 131.2');
  expect(lost).toContain('ELIMINATED');
  expect(lost).not.toContain('data-path-line="out"');

  const champ = renderToStaticMarkup(<BracketPage bracket={done} subtitle="" initialTeam={2} />);
  expect(champ).toContain('BEAT #3 TEAM 3 · 130.0–90.0');
  expect(champ).toContain('BEAT #4 TEAM 4 · 120.0–99.0');
  expect(champ).toContain('CHAMPIONS');
  expect(champ.match(/data-path-line="in"/g)).toHaveLength(2);
});

it('traces nothing until a team is picked, or when the picked team is not in the bracket', () => {
  expect(html(traced)).not.toContain('data-title-path');
  expect(html(traced)).not.toContain('data-on-path');
  const gone = renderToStaticMarkup(<BracketPage bracket={traced} subtitle="" initialTeam={42} />);
  expect(gone).not.toContain('data-title-path');
  expect(gone).toContain('role="button"');
});

it('draws both placement ladders like ESPN, with TBD slots, routes and Loser’s Lounge odds', async () => {
  const { buildBracket } = await import('../espn/bracket');
  const { loungeOdds } = await import('../espn/ladder');
  const periods: Record<string, number[]> = {};
  for (let p = 1; p <= 17; p++) periods[String(p)] = [p];
  const ids = Array.from({ length: 12 }, (_, i) => i + 1);
  const info = {
    week: 15,
    name: 'League',
    teams: ids.map(id => ({ id, name: `Team ${id}`, owner: `owner${id}` })),
    raw: { settings: { scheduleSettings: { matchupPeriodCount: 14, matchupPeriods: periods } }, teams: ids.map(id => ({ id, playoffSeed: id })) },
  };
  const g = (id: number, tier: string, home: number, away: number) => ({ id, matchupPeriodId: 15, playoffTierType: tier, winner: 'UNDECIDED', home: { teamId: home }, away: { teamId: away } });
  const built = buildBracket(info as any, [
    g(1, 'WINNERS_BRACKET', 1, 8), g(2, 'WINNERS_BRACKET', 4, 5), g(3, 'WINNERS_BRACKET', 2, 7), g(4, 'WINNERS_BRACKET', 3, 6),
    g(5, 'LOSERS_CONSOLATION_LADDER', 10, 9), g(6, 'LOSERS_CONSOLATION_LADDER', 12, 11),
  ]);
  const out = html({ ...built, loungeOdds: loungeOdds(built.ladders!, undefined) });

  expect(out).toContain('data-ladder="WINNERS_CONSOLATION_LADDER"');
  expect(out).toContain('data-ladder="LOSERS_CONSOLATION_LADDER"');
  expect(out).toContain('GmC1 · W TO GmC3, L TO GmC4');
  expect(out).toContain('GmC6 · LOSER TO THE LOUNGE');
  expect(out).toContain('TBD · ROUND 2 · WEEK 16');
  expect(out).toContain('LOSER GmC1');
  expect(out).toContain('QUARTERFINAL LOSER');
  expect(out.match(/data-lounge-odds-team=/g)).toHaveLength(4);
});
