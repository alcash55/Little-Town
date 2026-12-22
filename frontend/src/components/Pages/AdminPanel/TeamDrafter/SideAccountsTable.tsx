import type { ReactElement } from 'react';
import {
  Box,
  CircularProgress,
  IconButton,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import { appColors } from '../../../../layout/Theme/appColors';
import { tableCellSx, textSecondary } from './teamDrafterStyles';
import type { SideAccount } from './drafterTypes';

interface SideAccountsTableProps {
  sideAccounts: SideAccount[];
  loading: boolean;
  onRemove: (id: string) => void;
}

export function SideAccountsTable(props: SideAccountsTableProps): ReactElement {
  const { sideAccounts, loading, onRemove } = props;

  if (loading) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 2 }}>
        <CircularProgress size={24} sx={{ color: appColors.accent }} />
      </Box>
    );
  }

  if (sideAccounts.length === 0) {
    return (
      <Typography variant="body1" sx={{ color: textSecondary }}>
        No side accounts tracked yet.
      </Typography>
    );
  }

  return (
    <Table size="small">
      <TableHead>
        <TableRow>
          {['RSN', 'Notes', 'Added', ''].map((h) => (
            <TableCell key={h} sx={{ ...tableCellSx, fontWeight: 600 }}>
              {h}
            </TableCell>
          ))}
        </TableRow>
      </TableHead>
      <TableBody>
        {sideAccounts.map((sa) => (
          <TableRow
            key={sa.id}
            hover
            sx={{ '&:hover': { backgroundColor: 'rgba(255,255,255,0.04)' } }}
          >
            <TableCell sx={tableCellSx}>{sa.rsn}</TableCell>
            <TableCell sx={tableCellSx}>{sa.notes ?? '-'}</TableCell>
            <TableCell sx={tableCellSx}>{new Date(sa.added_at).toLocaleDateString()}</TableCell>
            <TableCell sx={{ ...tableCellSx, textAlign: 'center' }}>
              <IconButton size="small" color="error" onClick={() => onRemove(sa.id)}>
                <DeleteOutlineIcon fontSize="small" />
              </IconButton>
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
