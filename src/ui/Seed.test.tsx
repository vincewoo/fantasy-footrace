import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { roundBannerText, SeedBadge } from './Seed';

it('names the round, the seeds and what is on the line', () => {
  expect(roundBannerText({ round: 'SEMIFINAL', stakes: 'advance', seeds: { me: 1, opp: 5 } })).toBe('SEMIFINAL · #1 VS #5 · WIN OR GO HOME');
  expect(roundBannerText({ round: 'CHAMPIONSHIP', stakes: 'title', seeds: { me: 3, opp: 1 } })).toBe('CHAMPIONSHIP · #3 VS #1 · WINNER TAKES THE TITLE');
  expect(roundBannerText({ round: 'CONSOLATION', stakes: 'consolation' })).toBe('CONSOLATION · PLAYING FOR PRIDE');
});

it('leaves the seeds out unless both are known', () => {
  expect(roundBannerText({ round: 'QUARTERFINAL', stakes: 'advance', seeds: { me: 4 } })).toBe('QUARTERFINAL · WIN OR GO HOME');
});

it('draws a seed badge only for a known seed', () => {
  expect(renderToStaticMarkup(<SeedBadge seed={3} />)).toContain('data-seed="3"');
  expect(renderToStaticMarkup(<SeedBadge seed={3} />)).toContain('>#3<');
  expect(renderToStaticMarkup(<SeedBadge />)).toBe('');
});
