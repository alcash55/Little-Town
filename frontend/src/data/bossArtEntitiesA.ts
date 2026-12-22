import type { BingoArtEntity } from './bingoArtTypes';

/** Boss and raid art, part 1 (Kill Count tiles). Edit via the how-to in `bingoArtEntities.ts`. */
export const bossArtEntitiesA: BingoArtEntity[] = [
  // ---------------------------------------------------------------------
  // Bosses / raids / minigames (Kill Count tiles) — `canonical` matches the
  // exact OSRS hiscores activity name (GET /api/hiscores/activities/list).
  // ---------------------------------------------------------------------
  {
    slug: 'abyssal-sire',
    kind: 'boss',
    canonical: 'Abyssal Sire',
    wikiFile: 'Abyssal_Sire_(phase_1).png',
  },
  {
    slug: 'alchemical-hydra',
    kind: 'boss',
    canonical: 'Alchemical Hydra',
    aliases: ['hydra'],
    wikiFile: 'Alchemical_Hydra_(serpentine).png',
  },
  { slug: 'amoxliatl', kind: 'boss', canonical: 'Amoxliatl', wikiFile: 'Amoxliatl.png' },
  { slug: 'araxxor', kind: 'boss', canonical: 'Araxxor', wikiFile: 'Araxxor.png' },
  { slug: 'artio', kind: 'boss', canonical: 'Artio', wikiFile: 'Artio.png' },
  // No single "Barrows" boss — six interchangeable brothers. Dharok is the
  // most widely recognized (brief: "use the six brothers or the
  // chest/tombstone render" — picking one clean brother render reads better
  // at tile size than a busy in-game screenshot of the crypt).
  {
    slug: 'barrows',
    kind: 'boss',
    canonical: 'Barrows Chests',
    aliases: ['barrows'],
    wikiFile: 'Dharok_the_Wretched.png',
  },
  { slug: 'brutus', kind: 'boss', canonical: 'Brutus', wikiFile: 'Brutus.png' },
  { slug: 'bryophyta', kind: 'boss', canonical: 'Bryophyta', wikiFile: 'Bryophyta.png' },
  { slug: 'callisto', kind: 'boss', canonical: 'Callisto', wikiFile: 'Callisto.png' },
  { slug: 'calvarion', kind: 'boss', canonical: "Calvar'ion", wikiFile: "Calvar'ion.png" },
  { slug: 'cerberus', kind: 'boss', canonical: 'Cerberus', wikiFile: 'Cerberus.png' },
  // Chambers of Xeric has no single boss render on the old board either —
  // the Great Olm (final boss) is THE recognizable CoX image; its render
  // even echoes the old board's green crystal/rock tile art.
  {
    slug: 'chambers-of-xeric',
    kind: 'boss',
    canonical: 'Chambers of Xeric',
    aliases: ['cox', 'chambers of xeric: challenge mode', 'cox cm', 'olm'],
    wikiFile: 'Great_Olm.png',
  },
  {
    slug: 'chaos-elemental',
    kind: 'boss',
    canonical: 'Chaos Elemental',
    wikiFile: 'Chaos_Elemental.png',
  },
  {
    slug: 'chaos-fanatic',
    kind: 'boss',
    canonical: 'Chaos Fanatic',
    wikiFile: 'Chaos_Fanatic.png',
  },
  {
    slug: 'commander-zilyana',
    kind: 'boss',
    canonical: 'Commander Zilyana',
    aliases: ['sara', 'saradomin', 'zilyana'],
    wikiFile: 'Commander_Zilyana.png',
  },
  {
    slug: 'corporeal-beast',
    kind: 'boss',
    canonical: 'Corporeal Beast',
    aliases: ['corp'],
    wikiFile: 'Corporeal_Beast.png',
  },
  {
    slug: 'crazy-archaeologist',
    kind: 'boss',
    canonical: 'Crazy Archaeologist',
    wikiFile: 'Crazy_archaeologist.png',
  },
  {
    slug: 'dagannoth-prime',
    kind: 'boss',
    canonical: 'Dagannoth Prime',
    wikiFile: 'Dagannoth_Prime.png',
  },
  {
    slug: 'dagannoth-rex',
    kind: 'boss',
    canonical: 'Dagannoth Rex',
    aliases: ['dks'],
    wikiFile: 'Dagannoth_Rex.png',
  },
  {
    slug: 'dagannoth-supreme',
    kind: 'boss',
    canonical: 'Dagannoth Supreme',
    wikiFile: 'Dagannoth_Supreme.png',
  },
  {
    slug: 'deranged-archaeologist',
    kind: 'boss',
    canonical: 'Deranged Archaeologist',
    wikiFile: 'Deranged_archaeologist.png',
  },
  {
    slug: 'doom-of-mokhaiotl',
    kind: 'boss',
    canonical: 'Doom of Mokhaiotl',
    aliases: ['doom'],
    wikiFile: 'Doom_of_Mokhaiotl.png',
  },
  {
    slug: 'duke-sucellus',
    kind: 'boss',
    canonical: 'Duke Sucellus',
    aliases: ['duke'],
    wikiFile: 'Duke_Sucellus.png',
  },
  {
    slug: 'general-graardor',
    kind: 'boss',
    canonical: 'General Graardor',
    aliases: ['bandos', 'graardor'],
    wikiFile: 'General_Graardor.png',
  },
  {
    slug: 'giant-mole',
    kind: 'boss',
    canonical: 'Giant Mole',
    aliases: ['mole'],
    wikiFile: 'Giant_Mole.png',
  },
  {
    slug: 'grotesque-guardians',
    kind: 'boss',
    canonical: 'Grotesque Guardians',
    aliases: ['gg', 'dusk', 'dawn'],
    wikiFile: 'Dawn.png',
  },
  { slug: 'hespori', kind: 'boss', canonical: 'Hespori', wikiFile: 'Hespori.png' },
  {
    slug: 'kalphite-queen',
    kind: 'boss',
    canonical: 'Kalphite Queen',
    aliases: ['kq'],
    wikiFile: 'Kalphite_Queen.png',
  },
  {
    slug: 'king-black-dragon',
    kind: 'boss',
    canonical: 'King Black Dragon',
    aliases: ['kbd'],
    wikiFile: 'King_Black_Dragon.png',
  },
  { slug: 'kraken', kind: 'boss', canonical: 'Kraken', wikiFile: 'Kraken.png' },
  {
    slug: 'kreearra',
    kind: 'boss',
    canonical: "Kree'Arra",
    aliases: ['arma', 'armadyl', 'kree'],
    wikiFile: "Kree'arra.png",
  },
  {
    slug: 'kril-tsutsaroth',
    kind: 'boss',
    canonical: "K'ril Tsutsaroth",
    aliases: ['zammy', 'zamorak', 'kril'],
    wikiFile: "K'ril_Tsutsaroth.png",
  },
];
