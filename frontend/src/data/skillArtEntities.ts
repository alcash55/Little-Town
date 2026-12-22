import type { BingoArtEntity } from './bingoArtTypes';

/** Skill cape art (Experience tiles). Edit via the how-to in `bingoArtEntities.ts`. */
export const skillArtEntities: BingoArtEntity[] = [
  // ---------------------------------------------------------------------
  // Skills (Experience tiles) — skill cape "detail" renders, the same
  // clean, transparent, high-res image the wiki uses on its item infoboxes.
  // ---------------------------------------------------------------------
  { slug: 'skill-attack', kind: 'skill', canonical: 'Attack', wikiFile: 'Attack_cape_detail.png' },
  {
    slug: 'skill-defence',
    kind: 'skill',
    canonical: 'Defence',
    wikiFile: 'Defence_cape_detail.png',
  },
  {
    slug: 'skill-strength',
    kind: 'skill',
    canonical: 'Strength',
    wikiFile: 'Strength_cape_detail.png',
  },
  {
    slug: 'skill-hitpoints',
    kind: 'skill',
    canonical: 'Hitpoints',
    aliases: ['hp'],
    wikiFile: 'Hitpoints_cape_detail.png',
  },
  {
    slug: 'skill-ranged',
    kind: 'skill',
    canonical: 'Ranged',
    aliases: ['range'],
    wikiFile: 'Ranging_cape_detail.png',
  },
  { slug: 'skill-prayer', kind: 'skill', canonical: 'Prayer', wikiFile: 'Prayer_cape_detail.png' },
  {
    slug: 'skill-magic',
    kind: 'skill',
    canonical: 'Magic',
    aliases: ['mage'],
    wikiFile: 'Magic_cape_detail.png',
  },
  {
    slug: 'skill-cooking',
    kind: 'skill',
    canonical: 'Cooking',
    wikiFile: 'Cooking_cape_detail.png',
  },
  {
    slug: 'skill-woodcutting',
    kind: 'skill',
    canonical: 'Woodcutting',
    aliases: ['wc'],
    wikiFile: 'Woodcutting_cape_detail.png',
  },
  {
    slug: 'skill-fletching',
    kind: 'skill',
    canonical: 'Fletching',
    wikiFile: 'Fletching_cape_detail.png',
  },
  {
    slug: 'skill-fishing',
    kind: 'skill',
    canonical: 'Fishing',
    wikiFile: 'Fishing_cape_detail.png',
  },
  {
    slug: 'skill-firemaking',
    kind: 'skill',
    canonical: 'Firemaking',
    aliases: ['fm'],
    wikiFile: 'Firemaking_cape_detail.png',
  },
  {
    slug: 'skill-crafting',
    kind: 'skill',
    canonical: 'Crafting',
    wikiFile: 'Crafting_cape_detail.png',
  },
  {
    slug: 'skill-smithing',
    kind: 'skill',
    canonical: 'Smithing',
    wikiFile: 'Smithing_cape_detail.png',
  },
  { slug: 'skill-mining', kind: 'skill', canonical: 'Mining', wikiFile: 'Mining_cape_detail.png' },
  {
    slug: 'skill-herblore',
    kind: 'skill',
    canonical: 'Herblore',
    wikiFile: 'Herblore_cape_detail.png',
  },
  {
    slug: 'skill-agility',
    kind: 'skill',
    canonical: 'Agility',
    aliases: ['agi'],
    wikiFile: 'Agility_cape_detail.png',
  },
  {
    slug: 'skill-thieving',
    kind: 'skill',
    canonical: 'Thieving',
    wikiFile: 'Thieving_cape_detail.png',
  },
  { slug: 'skill-slayer', kind: 'skill', canonical: 'Slayer', wikiFile: 'Slayer_cape_detail.png' },
  {
    slug: 'skill-farming',
    kind: 'skill',
    canonical: 'Farming',
    wikiFile: 'Farming_cape_detail.png',
  },
  {
    slug: 'skill-runecraft',
    kind: 'skill',
    canonical: 'Runecraft',
    aliases: ['runecrafting', 'rc'],
    wikiFile: 'Runecraft_cape_detail.png',
  },
  { slug: 'skill-hunter', kind: 'skill', canonical: 'Hunter', wikiFile: 'Hunter_cape_detail.png' },
  {
    slug: 'skill-construction',
    kind: 'skill',
    canonical: 'Construction',
    aliases: ['con', 'con.'],
    wikiFile: 'Construct._cape_detail.png',
  },
  {
    slug: 'skill-sailing',
    kind: 'skill',
    canonical: 'Sailing',
    wikiFile: 'Sailing_cape_detail.png',
  },
];
