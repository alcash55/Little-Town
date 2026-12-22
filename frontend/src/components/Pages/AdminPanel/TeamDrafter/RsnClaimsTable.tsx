import type { ReactElement } from 'react';
import {
  Box,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { ClaimActions } from './ClaimActions';
import { mutedText, tableCellSx } from './teamDrafterStyles';
import type { RsnClaimsListProps } from './RsnClaimsList';

export function RsnClaimsTable({
  claims,
  onRelease,
  onReassign,
}: RsnClaimsListProps): ReactElement {
  return (
    <TableContainer sx={{ width: '100%', overflowX: 'auto' }}>
      <Table size="small" sx={{ minWidth: 640 }}>
        <TableHead>
          <TableRow>
            {['RSN', 'Claimed By', 'Claimed', 'Actions'].map((h, i) => (
              <TableCell
                key={h}
                align={i === 3 ? 'right' : 'left'}
                sx={{ ...tableCellSx, fontWeight: 600, whiteSpace: 'nowrap' }}
              >
                {h}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {claims.map((claim) => (
            <TableRow
              key={claim.rsnNormalized}
              sx={{ '&:hover': { backgroundColor: 'rgba(255,255,255,0.04)' } }}
            >
              <TableCell sx={{ ...tableCellSx, whiteSpace: 'nowrap' }}>{claim.rsn}</TableCell>
              <TableCell sx={tableCellSx}>
                {claim.username || (
                  <Box component="span" sx={{ color: mutedText }}>
                    (unknown)
                  </Box>
                )}
              </TableCell>
              <TableCell sx={{ ...tableCellSx, whiteSpace: 'nowrap' }}>
                {new Date(claim.claimedAt).toLocaleDateString()}
              </TableCell>
              <TableCell sx={{ ...tableCellSx, textAlign: 'right' }}>
                <ClaimActions claim={claim} onRelease={onRelease} onReassign={onReassign} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
