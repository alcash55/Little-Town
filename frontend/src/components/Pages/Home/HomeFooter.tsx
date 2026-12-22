import { Button, Divider, Stack, Typography } from '@mui/material';
import { clan } from '../../../config/clan';

export function HomeFooter(): React.JSX.Element {
  return (
    <>
      <Divider />
      <Stack
        direction="row"
        useFlexGap
        sx={{ pt: 2, justifyContent: 'space-between', flexWrap: 'wrap' }}
      >
        <Typography variant="caption" color="text.secondary">
          {clan.name} · Old School RuneScape community
        </Typography>
        {clan.discordInviteUrl && (
          <Button
            component="a"
            href={clan.discordInviteUrl}
            target="_blank"
            rel="noreferrer"
            size="small"
          >
            Clan Discord ↗
          </Button>
        )}
      </Stack>
    </>
  );
}
