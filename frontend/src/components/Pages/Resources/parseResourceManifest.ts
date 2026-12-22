import type { JsonValue } from '../../../utils/JsonValue';
import type {
  LinkKind,
  ResourceCategory,
  ResourceItem,
  ResourceLink,
  ResourceManifest,
  ResourceSection,
  RuneliteConfig,
  RuneliteKind,
  SectionKind,
} from './types';

const SECTION_KINDS: readonly SectionKind[] = [
  'guides',
  'tileMarkers',
  'dataSheets',
  'media',
  'tools',
  'text',
];
const LINK_KINDS: readonly LinkKind[] = [
  'youtube',
  'streamable',
  'imgur',
  'sheet',
  'wiki',
  'other',
];
const RUNELITE_KINDS: readonly RuneliteKind[] = ['npcMarkers', 'tileMarkers', 'other'];

function field(value: JsonValue | undefined, key: string): JsonValue | undefined {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return undefined;
  return value[key];
}

function oneOf<T extends string>(allowed: readonly T[], value: JsonValue | undefined): T | null {
  return allowed.find((option) => option === value) ?? null;
}

/** Parses every element, or returns null when any element is malformed. */
function parseAll<T>(value: JsonValue | undefined, parse: (v: JsonValue) => T | null): T[] | null {
  if (!Array.isArray(value)) return null;
  const parsed: T[] = [];
  for (const element of value) {
    const result = parse(element);
    if (result === null) return null;
    parsed.push(result);
  }
  return parsed;
}

function parseLink(value: JsonValue): ResourceLink | null {
  const label = field(value, 'label');
  const url = field(value, 'url');
  const kind = oneOf(LINK_KINDS, field(value, 'kind'));
  if (typeof label !== 'string' || typeof url !== 'string' || kind === null) return null;
  return { label, url, kind };
}

function parseRunelite(value: JsonValue): RuneliteConfig | null {
  const label = field(value, 'label');
  const json = field(value, 'json');
  const kind = oneOf(RUNELITE_KINDS, field(value, 'kind'));
  if (typeof label !== 'string' || typeof json !== 'string' || kind === null) return null;
  return { label, kind, json };
}

function parseStrings(value: JsonValue): string | null {
  return typeof value === 'string' ? value : null;
}

function parseItem(value: JsonValue): ResourceItem | null {
  const id = field(value, 'id');
  const title = field(value, 'title');
  if (typeof id !== 'string' || typeof title !== 'string') return null;
  const description = field(value, 'description');
  const images = parseAll(field(value, 'images'), parseStrings);
  const links = parseAll(field(value, 'links'), parseLink);
  const runeliteJson = field(value, 'runelite');
  const runelite = runeliteJson === undefined ? null : parseRunelite(runeliteJson);
  return {
    id,
    title,
    ...(typeof description === 'string' ? { description } : {}),
    ...(images ? { images } : {}),
    ...(links ? { links } : {}),
    ...(runelite ? { runelite } : {}),
  };
}

function parseSection(value: JsonValue): ResourceSection | null {
  const kind = oneOf(SECTION_KINDS, field(value, 'kind'));
  const title = field(value, 'title');
  const items = parseAll(field(value, 'items'), parseItem);
  if (kind === null || typeof title !== 'string' || items === null) return null;
  return { kind, title, items };
}

function parseCategory(value: JsonValue): ResourceCategory | null {
  const id = field(value, 'id');
  const name = field(value, 'name');
  const group = field(value, 'group');
  const order = field(value, 'order');
  const sections = parseAll(field(value, 'sections'), parseSection);
  if (typeof id !== 'string' || typeof name !== 'string') return null;
  if (typeof order !== 'number' || sections === null) return null;
  return { id, name, order, sections, ...(typeof group === 'string' ? { group } : {}) };
}

/**
 * Validates the static resources manifest once at module load. Returns null
 * when the data does not match the contract in types.ts, so the page can show
 * its error state instead of rendering half-typed data.
 */
export function parseResourceManifest(json: JsonValue): ResourceManifest | null {
  const generatedAt = field(json, 'generatedAt');
  const categories = parseAll(field(json, 'categories'), parseCategory);
  if (typeof generatedAt !== 'string' || categories === null) return null;
  return { generatedAt, categories };
}
