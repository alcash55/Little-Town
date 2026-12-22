import { useCallback, useRef } from 'react';

export type FingerprintRecorder<Key extends string> = (key: Key, value: string) => void;

interface Fingerprints<Key extends string> {
  record: FingerprintRecorder<Key>;
  serialize: () => string;
}

/**
 * Each fetch records a serialized copy of what it loaded. A poller compares
 * the combined string tick to tick, so it can tell "nothing changed" from
 * "something changed" without a dedicated endpoint.
 */
export function useFingerprints<Key extends string>(): Fingerprints<Key> {
  const partsRef = useRef<Partial<Record<Key, string>>>({});

  const record = useCallback<FingerprintRecorder<Key>>((key, value) => {
    partsRef.current[key] = value;
  }, []);
  const serialize = useCallback(() => JSON.stringify(partsRef.current), []);

  return { record, serialize };
}
