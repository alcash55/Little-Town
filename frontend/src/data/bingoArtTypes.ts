export type BingoArtKind = 'boss' | 'skill' | 'item' | 'activity';

export interface BingoArtEntity {
  /** Asset filename (without extension) under assets/Images/bosses/. Stable — don't rename casually. */
  slug: string;
  kind: BingoArtKind;
  /**
   * The exact OSRS hiscores activity/skill name (Kill Count / Experience
   * tiles) or exact item name (Drops tiles) — the primary, highest-priority
   * match key.
   */
  canonical: string;
  /** Extra free-text shorthand an admin might hand-type instead of the canonical name (matched case-insensitively). */
  aliases?: string[];
  /** OSRS wiki file name this asset was sourced from (provenance + re-download key), e.g. "General_Graardor.png". */
  wikiFile: string;
}
