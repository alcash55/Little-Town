import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, expect, it } from 'vitest';
import { FinalScoresAlert } from './FinalScoresAlert';

afterEach(cleanup);

it('says scores may still change while the last refresh is open', () => {
  render(<FinalScoresAlert refresh={{ finished: false, missing: [] }} />);
  expect(screen.getByRole('alert').textContent).toContain('may still change');
});

it('names the accounts that kept their last saved score', () => {
  render(<FinalScoresAlert refresh={{ finished: true, missing: ['Zezima', 'Alt One'] }} />);
  expect(screen.getByRole('alert').textContent).toContain('Zezima, Alt One');
});

it('says scores are final', () => {
  render(<FinalScoresAlert refresh={{ finished: true, missing: [] }} />);
  expect(screen.getByRole('alert').textContent).toContain('Scores are final.');
});
