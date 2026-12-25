import { existsSync, readdirSync, statSync } from 'node:fs';
import { join, parse } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resolveResourceImage, resolveResourceThumb } from './resolveResourceImage';

const IMAGE_ROOT = join(__dirname, '../../../assets/Images/resources');
const NEEDS_THUMB_BYTES = 20 * 1024;

function sourceImages(): string[] {
  return readdirSync(IMAGE_ROOT, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .flatMap((dir) =>
      readdirSync(join(IMAGE_ROOT, dir.name), { withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => `${dir.name}/${entry.name}`),
    );
}

describe('resolveResourceThumb', () => {
  it('returns the small thumbnail for an image that has one', () => {
    const thumb = resolveResourceThumb('tob/bad-crabs-osrs.jpg');
    expect(thumb).toBeDefined();
    expect(thumb).toContain('bad-crabs-osrs');
    expect(thumb).not.toBe(resolveResourceImage('tob/bad-crabs-osrs.jpg'));
  });

  it('falls back to the full image when there is no thumbnail', () => {
    const small = 'tob/for-tomatoes.png';
    expect(resolveResourceThumb(small)).toBe(resolveResourceImage(small));
  });

  it('returns undefined for a path with no image', () => {
    expect(resolveResourceThumb('tob/not-a-real-image.png')).toBeUndefined();
  });
});

describe('resource thumbnails on disk', () => {
  it('exist for every image large enough to slow a phone down', () => {
    const missing = sourceImages().filter((path) => {
      const size = statSync(join(IMAGE_ROOT, path)).size;
      if (size <= NEEDS_THUMB_BYTES) return false;
      const { dir, name } = parse(path);
      return !existsSync(join(IMAGE_ROOT, dir, 'thumbs', `${name}.webp`));
    });
    expect(
      missing,
      'Add a 240x240 WebP under <category>/thumbs/. Command: frontend/src/data/README.md',
    ).toEqual([]);
  });
});
