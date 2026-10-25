import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import type { TickerGame } from '../espn/scoreboard';
import { GameTicker, tickerStep } from './GameTicker';

const game = (edit: Partial<TickerGame> = {}): TickerGame => ({
  id: 'g1',
  date: Date.parse('2026-09-27T17:00Z'),
  away: { abbrev: 'LAC', score: 24 },
  home: { abbrev: 'BUF', score: 17 },
  state: 'in',
  label: 'Q3 4:12',
  ...edit,
});

const render = (games: TickerGame[]): string => renderToStaticMarkup(<GameTicker games={games} />);

it('draws nothing at all for a week with no games', () => {
  expect(render([])).toBe('');
});

it('draws one item per game, in the order it was given them', () => {
  const games = [
    game({ id: 'a' }),
    game({
      id: 'b',
      state: 'pre',
      label: '9/27 - 1:00 PM EDT',
      away: { abbrev: 'CHI', score: 0 },
      home: { abbrev: 'DEN', score: 0 },
    }),
    game({ id: 'c', state: 'post', label: 'FINAL' }),
  ];
  const markup = render(games);

  expect(markup.match(/data-ticker-game=/g)).toHaveLength(games.length);
  expect(markup.indexOf('data-ticker-game="a"')).toBeLessThan(markup.indexOf('data-ticker-game="b"'));
  expect(markup.indexOf('data-ticker-game="b"')).toBeLessThan(markup.indexOf('data-ticker-game="c"'));
  expect(markup).toContain('LAC ');
  expect(markup).toContain('Q3 4:12');
  expect(markup).toContain('CHI @ DEN  9/27 - 1:00 PM EDT');
  expect(markup).toContain('data-ticker-toggle');
  expect(markup).toContain('>PAUSE<');
});

it('bolds the winning score of a finished game and nothing else', () => {
  const final = render([game({ state: 'post', label: 'FINAL' })]);

  expect(final.match(/font-weight:bold/g)).toHaveLength(1);
  expect(final).toContain('<span style="font-weight:bold">24</span>');
  expect(render([game()])).not.toContain('font-weight:bold');
});

it('renders without a window, so server rendering cannot throw', () => {
  expect(typeof window).toBe('undefined');
  expect(() => render([game()])).not.toThrow();
});

it('steps the track at pxPerSec and wraps to the start at the end', () => {
  expect(tickerStep(0, 1000, 500)).toBe(30);
  expect(tickerStep(490, 1000, 500)).toBe(0);
  expect(tickerStep(10, 500, 0)).toBe(0);
  expect(tickerStep(100, 1000, 500, 60)).toBe(160);
  expect(tickerStep(450, 1000, 500, 60)).toBe(0);
});
