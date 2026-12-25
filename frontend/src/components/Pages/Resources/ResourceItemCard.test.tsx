import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import ResourceItemCard from './ResourceItemCard';
import { resolveResourceImage, resolveResourceThumb } from './resolveResourceImage';
import type { ResourceItem } from './types';

const item: ResourceItem = {
  id: 'tob-test',
  title: 'Bad crabs',
  images: ['tob/bad-crabs-osrs.jpg'],
};

describe('ResourceItemCard images', () => {
  it('shows the small thumbnail in the strip and the full image in the lightbox', () => {
    render(<ResourceItemCard item={item} />);

    const thumb = screen.getByRole('img', { name: 'Bad crabs image' });
    expect(thumb.getAttribute('src')).toBe(resolveResourceThumb('tob/bad-crabs-osrs.jpg'));

    fireEvent.click(screen.getByRole('button', { name: /view image 1 of 1/i }));

    const full = screen
      .getAllByRole('img', { name: 'Bad crabs image' })
      .find((img) => img !== thumb);
    expect(full?.getAttribute('src')).toBe(resolveResourceImage('tob/bad-crabs-osrs.jpg'));
  });
});
