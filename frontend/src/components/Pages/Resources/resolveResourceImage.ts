/**
 * Resolves a DATA CONTRACT image path (relative to
 * `.../assets/Images/resources/`, e.g. "tob/bad-crabs.jpg") to a bundled
 * asset URL. Missing images resolve to `undefined` — callers must degrade to
 * a placeholder, never a broken <img>.
 *
 * Assets live under `src/assets/Images/resources/**` (R2.a).
 *
 * Each large image has a 240x240 WebP twin at `<category>/thumbs/<name>.webp`
 * for the 96 px thumbnails. Full-size files are 50 to 200 kB each, and a phone
 * on a slow link fetched about a dozen of them before the first thumbnail
 * could paint.
 */

// `?no-inline` keeps every image a separate file. Without it, Vite base64-inlines
// anything under `build.assetsInlineLimit` (4 kB) into the Resources JS chunk,
// which added ~21 kB of image data to the script whether or not a card showed.
const realImages = import.meta.glob<string>(
  '/src/assets/Images/resources/**/*.{png,jpg,jpeg,webp,gif}',
  {
    eager: true,
    import: 'default',
    query: '?no-inline',
  },
);

function keyAfter(fullPath: string, marker: string): string | null {
  const idx = fullPath.indexOf(marker);
  return idx === -1 ? null : fullPath.slice(idx + marker.length);
}

const imageMap: Record<string, string> = {};

for (const [path, url] of Object.entries(realImages)) {
  const key = keyAfter(path, '/assets/Images/resources/');
  if (key) imageMap[key] = url;
}

/** Returns a bundled URL for a resource image path, or undefined if missing. */
export function resolveResourceImage(relativePath: string): string | undefined {
  return imageMap[relativePath];
}

/**
 * Returns the thumbnail URL for a resource image path. Images small enough to
 * need no thumbnail, and new images added without one, fall back to the full
 * image, so a missing thumbnail costs bytes but never breaks the page.
 */
export function resolveResourceThumb(relativePath: string): string | undefined {
  const slash = relativePath.lastIndexOf('/');
  const dot = relativePath.lastIndexOf('.');
  const stem = dot > slash ? relativePath.slice(0, dot) : relativePath;
  const thumbPath = `${stem.slice(0, slash + 1)}thumbs/${stem.slice(slash + 1)}.webp`;
  return imageMap[thumbPath] ?? imageMap[relativePath];
}
