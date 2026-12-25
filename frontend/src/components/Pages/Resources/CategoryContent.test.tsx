import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { CategoryContent } from './CategoryContent';
import type { ResourceCategory } from './types';

const category: ResourceCategory = {
  id: 'tob',
  name: 'Theatre of Blood',
  order: 1,
  sections: [
    { kind: 'guides', title: 'Guides & videos', items: [{ id: 'tob-guide', title: 'Maiden' }] },
    { kind: 'media', title: 'Media', items: [{ id: 'tob-media', title: 'Bloat' }] },
  ],
};

describe('CategoryContent', () => {
  afterEach(cleanup);

  it('names each section by its heading, even when the title has spaces and symbols', () => {
    render(<CategoryContent category={category} />);

    expect(screen.getByRole('region', { name: 'Guides & videos' })).toBeTruthy();
    expect(screen.getByRole('region', { name: 'Media' })).toBeTruthy();
  });

  it('keeps unique region names when two categories share a section title', () => {
    render(
      <>
        <CategoryContent category={category} />
        <CategoryContent category={{ ...category, id: 'cox', name: 'Chambers of Xeric' }} />
      </>,
    );

    const regions = screen.getAllByRole('region', { name: 'Guides & videos' });
    expect(regions).toHaveLength(2);
    const ids = regions.map((region) => region.getAttribute('aria-labelledby'));
    expect(new Set(ids).size).toBe(2);
  });

  it('steps headings down one level at a time under the page title', () => {
    render(<CategoryContent category={category} />);

    expect(screen.getByRole('heading', { level: 2, name: 'Theatre of Blood' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Guides & videos' })).toBeTruthy();
  });
});
