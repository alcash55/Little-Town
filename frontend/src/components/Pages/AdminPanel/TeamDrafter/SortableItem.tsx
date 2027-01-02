import type { ReactElement } from 'react';
import { UniqueIdentifier } from '@dnd-kit/core';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Box, Chip, Tooltip } from '@mui/material';
import DragIndicatorIcon from '@mui/icons-material/DragIndicator';
import LockIcon from '@mui/icons-material/Lock';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import { appColors } from '../../../../layout/Theme/appColors';
import { textPrimary } from './teamDrafterStyles';

const chipSx = {
  cursor: 'grab',
  backgroundColor: appColors.raised,
  color: textPrimary,
  width: '100%',
  justifyContent: 'flex-start',
  '&:hover': { backgroundColor: appColors.surface },
  border: `1px solid ${appColors.cardBorder}`,
  borderRadius: 1,
  minHeight: 42,
  touchAction: 'none',
  '&:focus-visible': { outline: `2px solid ${appColors.accent}`, outlineOffset: 2 },
};

const dragIcon = <DragIndicatorIcon sx={{ fill: 'rgba(255,255,255,0.6)' }} />;

function UnclaimedLabel({ text }: { text: string }): ReactElement {
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
      {text}
      <WarningAmberIcon fontSize="inherit" sx={{ color: 'warning.main' }} aria-label="unclaimed" />
    </Box>
  );
}

interface SortableItemProps {
  id: UniqueIdentifier;
  /**
   * No rsn_claims row points at this RSN yet, so an admin typed this player
   * in rather than the player confirming their own account. Mirrors the flag
   * Player Management already shows via its own UnclaimedBadge.
   */
  isUnclaimed?: boolean;
  /**
   * The drafter shows a captain on the team they captain, whatever team_id a
   * submit saves, so a drag would report success and then snap back.
   */
  isCaptain?: boolean;
}

export function SortableItem({
  id,
  isUnclaimed = false,
  isCaptain = false,
}: SortableItemProps): ReactElement {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
    data: { type: 'item' },
    disabled: { draggable: isCaptain },
  });

  // dnd-kit describes every item as something to pick up with Space, which a
  // captain cannot be.
  const dragAttributes = isCaptain
    ? { ...attributes, 'aria-roledescription': undefined, 'aria-describedby': undefined }
    : attributes;

  const name = isCaptain ? `${id}, captain` : String(id);

  const chip = (
    <Chip
      icon={isCaptain ? <LockIcon fontSize="small" /> : dragIcon}
      ref={setNodeRef}
      {...dragAttributes}
      {...listeners}
      label={isUnclaimed ? <UnclaimedLabel text={String(id)} /> : name}
      aria-label={name}
      sx={{
        ...chipSx,
        ...(isCaptain && { cursor: 'default' }),
        transform: CSS.Translate.toString(transform),
        transition,
        opacity: isDragging ? 0.4 : 1,
      }}
    />
  );

  if (!isUnclaimed) return chip;

  return (
    <Tooltip describeChild title="No linked account has claimed this RSN yet">
      {chip}
    </Tooltip>
  );
}
