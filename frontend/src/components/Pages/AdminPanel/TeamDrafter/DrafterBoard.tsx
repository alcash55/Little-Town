import type { Dispatch, ReactElement, SetStateAction } from 'react';
import { DndContext, DragOverlay, MeasuringStrategy } from '@dnd-kit/core';
import { Box, Chip } from '@mui/material';
import Grid from '@mui/material/Grid';
import { appColors } from '../../../../layout/Theme/appColors';
import { DroppableContainer } from './DroppableContainer';
import { SortableItem } from './SortableItem';
import { useDrafterDnd } from './useDrafterDnd';
import type { BingoTeam, DraftItems } from './drafterTypes';

export interface DrafterBoardProps {
  teams: BingoTeam[];
  draftItems: DraftItems;
  setDraftItems: Dispatch<SetStateAction<DraftItems>>;
  /** Last-saved layout, where a cancelled drag returns after a mid-drag reload. */
  savedDraftItems: DraftItems;
  /** Players the server keeps on the team they captain. */
  captainRsns: Set<string>;
  /** RSNs with no rsn_claims row yet (admin-entered, not self-claimed). */
  unclaimedRsnSet: Set<string>;
}

const layoutSx = {
  display: 'flex',
  flexDirection: { xs: 'column', md: 'row' },
  gap: 2,
  width: '100%',
  minWidth: 0,
};

const overlaySx = {
  backgroundColor: appColors.accent,
  color: appColors.onAccent,
  cursor: 'grabbing',
};

export function DrafterBoard(props: DrafterBoardProps): ReactElement {
  const { teams, draftItems, unclaimedRsnSet, captainRsns } = props;
  const dnd = useDrafterDnd(props);
  const pool = draftItems['pool'] ?? [];

  return (
    <DndContext
      sensors={dnd.sensors}
      collisionDetection={dnd.collisionDetection}
      measuring={{ droppable: { strategy: MeasuringStrategy.Always } }}
      onDragStart={dnd.onDragStart}
      onDragOver={dnd.onDragOver}
      onDragEnd={dnd.onDragEnd}
      onDragCancel={dnd.onDragCancel}
    >
      <Box sx={layoutSx}>
        <Box sx={{ width: { xs: '100%', md: '26%', lg: '20%' }, minWidth: 170 }}>
          <DroppableContainer id="pool" label="Player Pool" items={pool}>
            {pool.map((rsn) => (
              <SortableItem key={rsn} id={rsn} isUnclaimed={unclaimedRsnSet.has(rsn)} />
            ))}
          </DroppableContainer>
        </Box>
        <Grid container spacing={2} sx={{ flex: 1, alignContent: 'flex-start', m: 0, minWidth: 0 }}>
          {teams.map((team) => (
            <Grid
              key={team.id}
              sx={{ display: 'flex', minWidth: 0 }}
              size={{ xs: 12, sm: 6, lg: 4 }}
            >
              <DroppableContainer id={team.id} label={team.name} items={draftItems[team.id] ?? []}>
                {(draftItems[team.id] ?? []).map((rsn) => (
                  <SortableItem key={rsn} id={rsn} isCaptain={captainRsns.has(rsn)} />
                ))}
              </DroppableContainer>
            </Grid>
          ))}
        </Grid>
      </Box>
      <DragOverlay>
        {dnd.activeId ? <Chip label={String(dnd.activeId)} sx={overlaySx} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
