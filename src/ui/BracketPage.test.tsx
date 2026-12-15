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
