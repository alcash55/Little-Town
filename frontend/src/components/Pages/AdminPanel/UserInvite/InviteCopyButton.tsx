import { useEffect, useState, type ReactElement } from 'react';
import { IconButton, Tooltip } from '@mui/material';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import CheckIcon from '@mui/icons-material/Check';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutlineOutlined';
import { appColors } from '../../../../layout/Theme';
import { CopyStatus } from '../../../CopyStatus';

const COPY_CONFIRM_MS = 1800;

interface Props {
  url: string | null;
  label: string;
}

function UnavailableCopyButton({ label }: { label: string }): ReactElement {
  return (
    <Tooltip title="Link only shown once, at creation">
      <span>
        <IconButton
          size="small"
          disabled
          aria-label={`Copy ${label} to clipboard (unavailable — link only shown once, at creation)`}
          sx={{ color: appColors.mutedText }}
        >
          <ContentCopyIcon fontSize="small" />
        </IconButton>
      </span>
    </Tooltip>
  );
}

type CopyState = 'idle' | 'copied' | 'failed';

function CopyIcon({ state }: { state: CopyState }): ReactElement {
  if (state === 'failed') return <ErrorOutlineIcon fontSize="small" />;
  if (state === 'copied') return <CheckIcon fontSize="small" />;
  return <ContentCopyIcon fontSize="small" />;
}

function copyColor(state: CopyState): string {
  if (state === 'failed') return '#f44336';
  return state === 'copied' ? appColors.accent : appColors.textSecondary;
}

function copyTitle(label: string, state: CopyState): string {
  if (state === 'failed') return 'Copy failed';
  return state === 'copied' ? 'Copied!' : `Copy ${label}`;
}

function ActiveCopyButton({ url, label }: { url: string; label: string }): ReactElement {
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), COPY_CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setCopyError(false);
    } catch {
      setCopyError(true);
    }
  };

  const state: CopyState = copyError ? 'failed' : copied ? 'copied' : 'idle';

  const announcement = { idle: '', copied: `Copied ${label} to clipboard`, failed: 'Copy failed' };

  return (
    <>
      <Tooltip title={copyTitle(label, state)}>
        <IconButton
          size="small"
          onClick={handleCopy}
          aria-label={`Copy ${label} to clipboard`}
          sx={{ color: copyColor(state) }}
        >
          <CopyIcon state={state} />
        </IconButton>
      </Tooltip>
      <CopyStatus message={announcement[state]} />
    </>
  );
}

/** Same copy-to-clipboard shape as Resources' RuneliteCopyControl, condensed
 * to an icon button for the invites table. */
const InviteCopyButton = ({ url, label }: Props): ReactElement =>
  url ? <ActiveCopyButton url={url} label={label} /> : <UnavailableCopyButton label={label} />;

export default InviteCopyButton;
