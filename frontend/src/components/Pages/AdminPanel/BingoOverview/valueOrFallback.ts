/** Like `||` for strings: an empty or missing value falls back too, which `??` would not do. */
export function valueOrFallback(value: string | null | undefined, fallback: string): string {
  if (!value) return fallback;
  return value;
}
