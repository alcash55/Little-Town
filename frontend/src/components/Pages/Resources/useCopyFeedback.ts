import { useEffect, useState } from 'react';

const COPY_CONFIRM_MS = 1800;

export interface CopyFeedback {
  copied: boolean;
  copyError: boolean;
  copy: () => Promise<void>;
}

/** Copies `text` to the clipboard and reports success for a moment, or failure until the next try. */
export function useCopyFeedback(text: string): CopyFeedback {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  useEffect(() => {
    if (!copied) return undefined;
    const timer = window.setTimeout(() => setCopied(false), COPY_CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
    }
  }

  return { copied, copyError, copy };
}
