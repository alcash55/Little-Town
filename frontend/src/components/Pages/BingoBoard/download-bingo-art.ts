#!/usr/bin/env bun
/**
 * download-bingo-art.ts — fetches the curated boss/skill/item/activity
 * renders for bingo tile artwork (TEAM-BRIEF.md Sprint 8, Track A item 1;
 * relocated here in Sprint 9, Track B item 1) from the OSRS wiki into
 * `frontend/src/assets/Images/bosses/`, where they're committed to the repo
 * and bundled at build time. The running app NEVER hotlinks
 * `oldschool.runescape.wiki` — this script is the only thing that talks to
 * it, and only when Alex re-runs it by hand.
 *
 * Colocated with the BingoBoard feature rather than living in repo-root
 * `tools/` (unlike `build-resources.ts`, which is genuinely cross-cutting —
 * see that file's header) since this one only ever touches BingoBoard's own
 * art pipeline. It's excluded from the app's `tsc`/`vite build` (see
 * `frontend/tsconfig.json`) since it's a standalone Bun CLI script, not
 * part of the shipped app bundle.
 *
 * The curated entity -> wiki-file mapping lives in
 * `../../../data/bingoArtEntities.ts` (a plain data module, hand-edited —
 * see the README note at the top of that file for how to add an entry).
 * This script is just the fetch step; it does no image sourcing decisions
 * of its own.
 *
 * Wiki file URLs follow the pattern
 *   https://oldschool.runescape.wiki/images/<File_Name>.png
 * (the same file the page's "File:<name>.png" media page points at —
 * see https://oldschool.runescape.wiki/w/General_Graardor#/media/File:General_Graardor.png
 * for the page-level equivalent). Requests are sequential with a short
 * delay and a descriptive User-Agent, per the wiki's fair-use expectations
 * for scripted access.
 *
 * Usage (run from anywhere — paths resolve off this file's own location):
 *   bun frontend/src/components/Pages/BingoBoard/download-bingo-art.ts                  # (re)download everything
 *   bun frontend/src/components/Pages/BingoBoard/download-bingo-art.ts --only zulrah,cox # only these slugs
 *   bun frontend/src/components/Pages/BingoBoard/download-bingo-art.ts --skip-existing   # don't re-fetch files already on disk
 * or, from `frontend/`, the equivalent package.json script:
 *   bun run art:bingo -- --only zulrah,cox
 */
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { bingoArtEntities } from '../../../data/bingoArtEntities.ts';

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../../..');
const OUT_DIR = path.join(REPO_ROOT, 'frontend/src/assets/Images/bosses');

const WIKI_BASE = 'https://oldschool.runescape.wiki/images/';
const USER_AGENT =
  'LittleTown-BingoArtBot/1.0 (https://littletown.gay/; contact: luckybuck228@gmail.com) - one-time curated asset fetch, see frontend/src/components/Pages/BingoBoard/download-bingo-art.ts';
const REQUEST_DELAY_MS = 350; // polite: sequential, small gap between requests

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function wikiFileUrl(wikiFile: string): string {
  // Encode each path segment so spaces/apostrophes/parens survive, but
  // don't touch the literal ".png"/".gif" extension or already-safe chars.
  return WIKI_BASE + wikiFile.split('/').map(encodeURIComponent).join('/');
}

interface DownloadResult {
  slug: string;
  status: 'ok' | 'skipped' | 'failed';
  detail?: string;
}

async function downloadOne(
  entity: (typeof bingoArtEntities)[number],
  skipExisting: boolean,
): Promise<DownloadResult> {
  const originalExt = path.extname(entity.wikiFile);
  const ext = originalExt === '' ? '.png' : originalExt;
  const destPath = path.join(OUT_DIR, `${entity.slug}${ext}`);

  // Large art is committed as WebP, so a .webp sibling counts as already on disk.
  const webpPath = destPath.replace(/\.png$/, '.webp');
  if (skipExisting && (existsSync(destPath) || existsSync(webpPath))) {
    return { slug: entity.slug, status: 'skipped', detail: 'already on disk' };
  }

  const url = wikiFileUrl(entity.wikiFile);
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': USER_AGENT },
      signal: AbortSignal.timeout(20_000),
    });
    if (!res.ok) {
      return { slug: entity.slug, status: 'failed', detail: `HTTP ${res.status} for ${url}` };
    }
    const buf = new Uint8Array(await res.arrayBuffer());
    if (buf.byteLength < 100) {
      // The wiki serves a tiny text/error body (not a real image) for a
      // missing file rather than always 404ing — guard against silently
      // committing a broken/placeholder asset.
      return {
        slug: entity.slug,
        status: 'failed',
        detail: `suspiciously small response (${buf.byteLength} bytes) for ${url}`,
      };
    }
    mkdirSync(OUT_DIR, { recursive: true });
    writeFileSync(destPath, buf);
    return { slug: entity.slug, status: 'ok' };
  } catch (error) {
    return {
      slug: entity.slug,
      status: 'failed',
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

/** CLI output goes through stdout/stderr directly: the console is this script's UI. */
function printLine(line: string): void {
  process.stdout.write(`${line}\n`);
}

function printWarning(line: string): void {
  process.stderr.write(`${line}\n`);
}

function selectEntities(args: string[]): {
  entities: typeof bingoArtEntities;
  skipExisting: boolean;
} {
  const onlyIdx = args.indexOf('--only');
  const onlySlugs =
    onlyIdx !== -1 ? new Set(args[onlyIdx + 1].split(',').map((s) => s.trim())) : null;
  const skipExisting = args.includes('--skip-existing');

  if (!onlySlugs) return { entities: bingoArtEntities, skipExisting };

  const entities = bingoArtEntities.filter((e) => onlySlugs.has(e.slug));
  const found = new Set(entities.map((e) => e.slug));
  for (const slug of onlySlugs) {
    if (!found.has(slug))
      printWarning(`[download-bingo-art] no entity with slug "${slug}" in bingoArtEntities.ts`);
  }
  return { entities, skipExisting };
}

function statusLabel(status: DownloadResult['status']): string {
  if (status === 'ok') return 'OK';
  return status === 'skipped' ? 'skip' : 'FAIL';
}

function reportResults(results: DownloadResult[]): void {
  const ok = results.filter((r) => r.status === 'ok').length;
  const skipped = results.filter((r) => r.status === 'skipped').length;
  const failed = results.filter((r) => r.status === 'failed');

  printLine(`\nDone: ${ok} downloaded, ${skipped} skipped, ${failed.length} failed.`);
  if (failed.length) {
    printLine('Failed entries (fix the wikiFile in bingoArtEntities.ts and re-run with --only):');
    for (const f of failed) printLine(`  - ${f.slug}: ${f.detail}`);
    process.exitCode = 1;
  }
}

async function main(): Promise<void> {
  const { entities, skipExisting } = selectEntities(process.argv.slice(2));

  printLine(`Fetching ${entities.length} asset(s) into ${path.relative(REPO_ROOT, OUT_DIR)}/ ...`);

  const results: DownloadResult[] = [];
  for (const entity of entities) {
    const result = await downloadOne(entity, skipExisting);
    results.push(result);
    const detail = result.detail ? ` — ${result.detail}` : '';
    printLine(`  [${statusLabel(result.status)}] ${entity.slug} (${entity.wikiFile})${detail}`);
    if (result.status !== 'skipped') await sleep(REQUEST_DELAY_MS);
  }

  reportResults(results);
}

await main();
