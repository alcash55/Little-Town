import type { ReactElement } from 'react';
import { Alert, Button, Dialog, DialogActions, DialogContent, DialogTitle } from '@mui/material';
import { darkTheme } from '../../../../layout/Theme/darkTheme';
import { SideAccountForm, type SideAccountFormProps } from './SideAccountForm';
import { SideAccountsTable } from './SideAccountsTable';
import { outlinedButtonSx, subtleBorder, textPrimary, textSecondary } from './teamDrafterStyles';
import type { BingoPlayer, SideAccount } from './drafterTypes';

export type SideAccountsDialogProps = SideAccountFormProps & {
  player: BingoPlayer;
  sideAccounts: SideAccount[];
  loadingSideAccounts: boolean;
  sideAccountError: string | null;
  onRemove: (id: string) => void;
  onClose: () => void;
};

const paperSx = { backgroundColor: darkTheme.palette.background.paper, color: textPrimary };

export function SideAccountsDialog(props: SideAccountsDialogProps): ReactElement {
  const { player, sideAccountError, onClose } = props;
  return (
    <Dialog open onClose={onClose} maxWidth="sm" fullWidth slotProps={{ paper: { sx: paperSx } }}>
      <DialogTitle sx={{ fontFamily: "'pacifico', cursive", color: textPrimary }}>
        Side Accounts - {player.rsn}
      </DialogTitle>
      <DialogContent dividers sx={{ borderColor: 'rgba(255,255,255,0.12)' }}>
        {sideAccountError && (
          <Alert severity="error" sx={{ mb: 2 }}>
            {sideAccountError}
          </Alert>
        )}
        <SideAccountForm {...props} />
        <SideAccountsTable
          sideAccounts={props.sideAccounts}
          loading={props.loadingSideAccounts}
          onRemove={props.onRemove}
        />
      </DialogContent>
      <DialogActions sx={{ borderTop: '1px solid rgba(255,255,255,0.12)' }}>
        <Button
          variant="outlined"
          onClick={onClose}
          sx={{ color: textSecondary, borderColor: subtleBorder, ...outlinedButtonSx }}
        >
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}
