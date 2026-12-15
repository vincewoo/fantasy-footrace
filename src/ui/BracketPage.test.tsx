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
