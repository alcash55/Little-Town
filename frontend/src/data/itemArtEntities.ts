import type { BingoArtEntity } from './bingoArtTypes';

/** Notable drop item art (Drops tiles). Edit via the how-to in `bingoArtEntities.ts`. */
export const itemArtEntities: BingoArtEntity[] = [
  // ---------------------------------------------------------------------
  // Notable drop items (Drops tiles) — the wiki's "detail" render, matching
  // the old board's item-icon style. Deliberately a small curated set of
  // common bingo drop targets, not the whole item DB (Drops tiles are free
  // text off the full ~4000-item OSRS price list — see BoardBuilder's
  // Autocomplete — so most Drops tiles will legitimately fall back to
  // text-only; add more entries here as Alex's boards need them).
  // ---------------------------------------------------------------------
  {
    slug: 'twisted-bow',
    kind: 'item',
    canonical: 'Twisted bow',
    aliases: ['tbow'],
    wikiFile: 'Twisted_bow_detail.png',
  },
  {
    slug: 'scythe-of-vitur',
    kind: 'item',
    canonical: 'Scythe of vitur',
    aliases: ['scythe'],
    wikiFile: 'Scythe_of_vitur_detail.png',
  },
  {
    slug: 'tumekens-shadow',
    kind: 'item',
    canonical: "Tumeken's shadow",
    aliases: ['shadow'],
    wikiFile: "Tumeken's_shadow_detail.png",
  },
  {
    slug: 'elysian-spirit-shield',
    kind: 'item',
    canonical: 'Elysian spirit shield',
    aliases: ['ely'],
    wikiFile: 'Elysian_spirit_shield_detail.png',
  },
  {
    slug: 'dragon-warhammer',
    kind: 'item',
    canonical: 'Dragon warhammer',
    aliases: ['dwh'],
    wikiFile: 'Dragon_warhammer_detail.png',
  },
  {
    slug: 'dragon-claws',
    kind: 'item',
    canonical: 'Dragon claws',
    aliases: ['d claws'],
    wikiFile: 'Dragon_claws_detail.png',
  },
  {
    slug: 'ancestral-hat',
    kind: 'item',
    canonical: 'Ancestral hat',
    aliases: ['ancestral'],
    wikiFile: 'Ancestral_hat_detail.png',
  },
  {
    slug: 'bandos-chestplate',
    kind: 'item',
    canonical: 'Bandos chestplate',
    wikiFile: 'Bandos_chestplate_detail.png',
  },
  {
    slug: 'armadyl-helmet',
    kind: 'item',
    canonical: 'Armadyl helmet',
    wikiFile: 'Armadyl_helmet_detail.png',
  },
  {
    slug: 'dinhs-bulwark',
    kind: 'item',
    canonical: "Dinh's bulwark",
    aliases: ['bulwark'],
    wikiFile: "Dinh's_bulwark_detail.png",
  },
  {
    slug: 'ghrazi-rapier',
    kind: 'item',
    canonical: 'Ghrazi rapier',
    aliases: ['rapier'],
    wikiFile: 'Ghrazi_rapier_detail.png',
  },
  {
    slug: 'avernic-defender-hilt',
    kind: 'item',
    canonical: 'Avernic defender hilt',
    aliases: ['avernic hilt'],
    wikiFile: 'Avernic_defender_hilt_detail.png',
  },
  {
    slug: 'kodai-insignia',
    kind: 'item',
    canonical: 'Kodai insignia',
    aliases: ['kodai'],
    wikiFile: 'Kodai_insignia_detail.png',
  },
  {
    slug: 'dragonfire-shield',
    kind: 'item',
    canonical: 'Dragonfire shield',
    aliases: ['dfs'],
    wikiFile: 'Dragonfire_shield_detail.png',
  },
  {
    slug: 'primordial-boots',
    kind: 'item',
    canonical: 'Primordial boots',
    aliases: ['prims'],
    wikiFile: 'Primordial_boots_detail.png',
  },
  {
    slug: 'occult-necklace',
    kind: 'item',
    canonical: 'Occult necklace',
    aliases: ['occult'],
    wikiFile: 'Occult_necklace_detail.png',
  },
  {
    slug: 'torva-full-helm',
    kind: 'item',
    canonical: 'Torva full helm',
    aliases: ['torva'],
    wikiFile: 'Torva_full_helm_detail.png',
  },
  {
    slug: 'justiciar-faceguard',
    kind: 'item',
    canonical: 'Justiciar faceguard',
    aliases: ['justiciar'],
    wikiFile: 'Justiciar_faceguard_detail.png',
  },
  { slug: 'voidwaker', kind: 'item', canonical: 'Voidwaker', wikiFile: 'Voidwaker_detail.png' },
  {
    slug: 'venator-bow',
    kind: 'item',
    canonical: 'Venator bow',
    wikiFile: 'Venator_bow_detail.png',
  },
  {
    slug: 'ancient-sceptre',
    kind: 'item',
    canonical: 'Ancient sceptre',
    wikiFile: 'Ancient_sceptre_detail.png',
  },
];
