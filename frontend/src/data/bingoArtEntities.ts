/**
 * Curated boss/skill/item/activity -> wiki-art mapping for bingo tiles
 * (TEAM-BRIEF.md Sprint 8, Track A items 1-2; extended with hiscores
 * "activity" entries — Leagues, Deadman Mode, clue scroll tiers,
 * minigames — in Sprint 9, Track B item 2b).
 *
 * This is the SINGLE hand-editable source of truth for bingo tile artwork:
 *  - `../components/Pages/BingoBoard/download-bingo-art.ts` reads `wikiFile` from every entry to
 *    (re)download the actual image into
 *    `frontend/src/assets/Images/bosses/<slug>.png` (committed to the repo —
 *    the running app never hotlinks the OSRS wiki at runtime).
 *  - `frontend/src/data/resolveBingoArt.ts` (the runtime resolver used by
 *    `BingoTile.tsx`) reads `canonical` + `aliases` to match a tile's
 *    free-text `task` to a `slug`, then loads the matching bundled image.
 *
 * The entries live in sibling files by kind (`skillArtEntities.ts`,
 * `bossArtEntitiesA.ts`, `bossArtEntitiesB.ts`, `activityArtEntities.ts`,
 * `itemArtEntities.ts`) so no one file grows past the size limit; this file
 * stitches them together. Edit the sibling that holds the entry you need.
 *
 * This file has NO framework dependencies (no React, no `import.meta.glob`)
 * so it can be imported both by the Vite frontend build and directly by the
 * plain Bun download script.
 *
 * ## How to add or fix an entry
 *
 * 1. Find the image on the OSRS wiki (https://oldschool.runescape.wiki) —
 *    easiest way is the page's own infobox image (right-click it -> "Open
 *    image in new tab" and read the filename from the URL), or search
 *    `https://oldschool.runescape.wiki/w/Special:Search?search=<name>`.
 *    Copy the exact filename into `wikiFile` (spaces -> underscores;
 *    apostrophes/parens are kept as-is, the download script URL-encodes
 *    them for you).
 * 2. Pick a readable, stable, kebab-case `slug` — this becomes the
 *    committed asset's filename, so avoid renaming an existing one (it'll
 *    silently orphan the old file under assets/Images/bosses/).
 * 3. Set `canonical` to the EXACT string the admin board builder offers for
 *    this task — the real OSRS hiscores activity/skill name (see
 *    `GET /api/hiscores/activities/list` / `/skills/list`, or just open the
 *    board builder's autocomplete) — so a board-builder-picked tile always
 *    resolves without relying on an alias. For Drops tiles, `canonical` is
 *    the exact OSRS item name. Add any shorthand an admin might hand-type
 *    instead (e.g. "cox", "bandos") to `aliases` — but check it doesn't
 *    already belong to another entry (a longer alias always wins the
 *    substring match in `resolveBingoArt.ts`, so a generic word borrowed from one
 *    entity can silently steal matches meant for a more specific one; see
 *    the `clue-scrolls-all`/`colosseum-glory` entries below for two examples
 *    of alias picks we deliberately avoided).
 * 4. Run `bun run art:bingo -- --only <slug>` (or with no `--only` to
 *    refresh everything) from `frontend/` to fetch the file.
 * 5. Unmatched tasks are NOT an error — BingoTile just falls back to the
 *    existing text-only tile design (see `resolveBingoArt` in
 *    `resolveBingoArt.ts`). There's no need to cover every possible task; only
 *    add entries for things Alex's teams actually put on boards.
 */

import { activityArtEntities } from './activityArtEntities';
import { bossArtEntitiesA } from './bossArtEntitiesA';
import { bossArtEntitiesB } from './bossArtEntitiesB';
import { itemArtEntities } from './itemArtEntities';
import { skillArtEntities } from './skillArtEntities';
import type { BingoArtEntity } from './bingoArtTypes';

export type { BingoArtEntity, BingoArtKind } from './bingoArtTypes';

/** Order matters: a later entry wins when two share a match key. */
export const bingoArtEntities: BingoArtEntity[] = [
  ...skillArtEntities,
  ...bossArtEntitiesA,
  ...bossArtEntitiesB,
  ...activityArtEntities,
  ...itemArtEntities,
];
