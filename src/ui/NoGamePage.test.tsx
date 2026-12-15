import { renderToStaticMarkup } from 'react-dom/server';
import { expect, it } from 'vitest';
import { NoGamePage } from './NoGamePage';

it('tells a bye team it waits for the next round', () => {
  const html = renderToStaticMarkup(<NoGamePage reason="bye" teamName="Olave Garden" subtitle="WEEK 15" />);
  expect(html).toContain('data-no-game="bye"');
  expect(html).toContain('Bye week');
  expect(html).toContain('Olave Garden has a first-round bye');
  expect(html).toContain('href="#"');
});

it('tells a team with no entry it has no game', () => {
  const html = renderToStaticMarkup(<NoGamePage reason="out" teamName="The Blue Js" subtitle="WEEK 15" />);
  expect(html).toContain('data-no-game="out"');
  expect(html).toContain('No game this week');
  expect(html).toContain('The Blue Js has no matchup this week.');
});
