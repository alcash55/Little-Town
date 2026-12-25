import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Stack,
  Typography,
} from '@mui/material';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import { CaptainStar } from '../../CaptainStar';
import { appColors } from '../../../layout/Theme';
import { fmtDate } from './helpers';
import { MobileTileRow } from './MobileTileRow';
import type { PlayerRow, TileInfo } from './useTeamData';

function PlayerHeading({ player }: { player: PlayerRow }): React.JSX.Element {
  return (
    <Stack sx={{ width: '100%' }}>
      <Stack direction="row" spacing={0.75} sx={{ alignItems: 'center' }}>
        {player.isCaptain && (
          <CaptainStar label="Team Captain" size={14} />
        )}
        <Typography variant="body2" sx={{ color: appColors.textPrimary, fontWeight: 600 }}>
          {player.rsn}
        </Typography>
      </Stack>
      <Typography variant="caption" sx={{ color: appColors.mutedText }}>
        {player.snapshotTakenAt ? `Synced ${fmtDate(player.snapshotTakenAt)}` : 'No snapshot yet'}
      </Typography>
    </Stack>
  );
}

export function MobilePlayerPanel({
  player,
  tiles,
}: {
  player: PlayerRow;
  tiles: TileInfo[];
}): React.JSX.Element {
  return (
    <Accordion
      disableGutters
      slotProps={{ heading: { component: 'h2' } }}
      sx={{
        width: '100%',
        bgcolor: 'background.paper',
        border: `1px solid ${appColors.subtleBorder}`,
        '&:before': { display: 'none' },
      }}
    >
      <AccordionSummary expandIcon={<ExpandMoreIcon sx={{ color: appColors.mutedText }} />}>
        <PlayerHeading player={player} />
      </AccordionSummary>
      <AccordionDetails sx={{ pt: 0 }}>
        <Stack divider={<Stack sx={{ borderTop: `1px solid rgba(255,255,255,0.05)` }} />}>
          {tiles.map((tile) => (
            <MobileTileRow key={tile.task} tile={tile} player={player} />
          ))}
        </Stack>
      </AccordionDetails>
    </Accordion>
  );
}
