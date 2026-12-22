/**
 * Shape of anything `JSON.parse` or `Response.json()` can produce. Decoding
 * helpers take this instead of `unknown` so the narrowing happens once, at the
 * point the data enters the program.
 */
export type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };
