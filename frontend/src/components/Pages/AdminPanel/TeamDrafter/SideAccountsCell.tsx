import type { ReactElement } from 'react';
import { Chip, Stack, Typography } from '@mui/material';
import { mutedText, textPrimary } from './teamDrafterStyles';
import type { SideAccount } from './drafterTypes';

export function SideAccountsCell({ sideAccounts }: { sideAccounts: SideAccount[] }): ReactElement {
  if (sideAccounts.length === 0) {
    return (
      <Typography variant="body2" sx={{ color: mutedText, fontSize: 13 }}>
        —
      </Typography>
    );
  }

  return (
    <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.5 }}>
      {sideAccounts.map((sa) => (
        <Chip
          key={sa.id}
          label={sa.rsn}
          size="small"
          variant="outlined"
          sx={{ color: textPrimary, borderColor: 'rgba(255,255,255,0.25)', fontSize: 12 }}
        />
      ))}
    </Stack>
  );
}
