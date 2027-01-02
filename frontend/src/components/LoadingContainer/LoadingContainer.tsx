import React, { ReactNode } from 'react';
import { Box, CircularProgress, Portal, Stack, Typography } from '@mui/material';
import LittleTownAnimation from '../../assets/Images/LittleTownAnimation.webp';
import LittleTownStill from '../../assets/Images/LittleTownStill.webp';
import { clan } from '../../config/clan';
import { darkTheme } from '../../layout/Theme';

interface Props {
  loading: boolean;
  children?: ReactNode;
  width: number;
  height: number;
}

export function LoadingContainer({ width, height, loading, children }: Props): React.JSX.Element {
  if (loading) {
    return (
      <Portal>
        <Box
          role="status"
          aria-label={`Loading ${clan.name}`}
          aria-busy="true"
          sx={{
            display: 'flex',
            position: 'fixed',
            inset: 0,
            height: '100dvh',
            zIndex: darkTheme.zIndex.modal + 1,
            justifyContent: 'center',
            alignItems: 'center',
            overflow: 'hidden',
            p: 0,
            bgcolor: darkTheme.palette.background.default,
          }}
        >
          {clan.loadingAnimation === 'little-town' ? (
            <picture>
              {/* CSS cannot pause an animated image, so reduced motion gets its first frame. */}
              <source media="(prefers-reduced-motion: reduce)" srcSet={LittleTownStill} />
              <img
                src={LittleTownAnimation}
                alt="Little Town loading animation"
                height={320}
                width={189}
                style={{ objectFit: 'contain', maxWidth: '100%', width, height }}
              />
            </picture>
          ) : (
            <Stack spacing={2} sx={{ alignItems: 'center', maxWidth: '100%', p: 2 }}>
              <CircularProgress aria-hidden="true" />
              <Typography sx={{ textAlign: 'center' }}>{clan.name}</Typography>
            </Stack>
          )}
        </Box>
      </Portal>
    );
  }

  return <>{children}</>;
}
