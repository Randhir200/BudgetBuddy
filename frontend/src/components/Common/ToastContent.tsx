import React from 'react';
import { Box, Paper, Typography, useTheme } from '@mui/material';
import CheckCircleRoundedIcon from '@mui/icons-material/CheckCircleRounded';
import ErrorRoundedIcon from '@mui/icons-material/ErrorRounded';
import InfoRoundedIcon from '@mui/icons-material/InfoRounded';
import WarningRoundedIcon from '@mui/icons-material/WarningRounded';
import type { CustomContentProps } from 'notistack';

const variantDetails = {
  default: { label: 'Notification', color: '#4F46E5', icon: <InfoRoundedIcon /> },
  success: { label: 'Success', color: '#059669', icon: <CheckCircleRoundedIcon /> },
  error: { label: 'Error', color: '#DC2626', icon: <ErrorRoundedIcon /> },
  warning: { label: 'Warning', color: '#D97706', icon: <WarningRoundedIcon /> },
  info: { label: 'Info', color: '#2563EB', icon: <InfoRoundedIcon /> },
};

const ToastContent = React.forwardRef<HTMLDivElement, CustomContentProps>(function ToastContent(
  { id, message, variant, action },
  ref,
) {
  const theme = useTheme();
  const details = variantDetails[variant as keyof typeof variantDetails] || variantDetails.default;
  const resolvedAction = typeof action === 'function' ? action(id) : action;
  const accent = theme.palette.mode === 'dark'
    ? ({ default: '#A5B4FC', success: '#34D399', error: '#F87171', warning: '#FBBF24', info: '#60A5FA' }[variant as keyof typeof variantDetails] || '#A5B4FC')
    : details.color;

  return (
    <Paper
      ref={ref}
      role="status"
      elevation={0}
      sx={{
        display: 'flex',
        alignItems: 'center',
        gap: 0.85,
        width: 'min(320px, calc(100vw - 32px))',
        minHeight: 40,
        px: 1.1,
        py: 0.55,
        borderRadius: 0,
        color: 'text.primary',
        background: theme.palette.mode === 'dark'
          ? 'linear-gradient(135deg, rgba(55,65,81,.78) 0%, rgba(31,41,55,.68) 52%, rgba(31,41,55,.82) 100%)'
          : 'linear-gradient(135deg, rgba(255,255,255,.78) 0%, rgba(248,250,252,.66) 52%, rgba(255,255,255,.82) 100%)',
        border: `1px solid ${theme.palette.mode === 'dark' ? 'rgba(255,255,255,.24)' : 'rgba(255,255,255,.82)'}`,
        borderLeft: `3px solid ${accent}`,
        boxShadow: 'none',
        backdropFilter: 'blur(14px) saturate(160%)',
        WebkitBackdropFilter: 'blur(14px) saturate(160%)',
        position: 'relative',
        overflow: 'hidden',
        '&::after': {
          content: '""',
          position: 'absolute',
          inset: 0,
          pointerEvents: 'none',
          background: theme.palette.mode === 'dark'
            ? 'linear-gradient(115deg, rgba(255,255,255,.10), transparent 42%, rgba(255,255,255,.025) 72%, transparent)'
            : 'linear-gradient(115deg, rgba(255,255,255,.72), transparent 42%, rgba(255,255,255,.12) 72%, transparent)',
        },
        '& > *': { position: 'relative', zIndex: 1 },
      }}
    >
      <Box sx={{ display: 'grid', placeItems: 'center', flexShrink: 0, color: accent, '& svg': { fontSize: 18 } }}>
        {details.icon}
      </Box>
      <Box sx={{ minWidth: 0, flex: 1 }}>
        {message != null && (
          <Typography variant="body2" noWrap sx={{ color: 'text.primary', fontSize: '0.82rem', fontWeight: 550, lineHeight: 1.25, textOverflow: 'ellipsis', overflow: 'hidden' }}>
            {message}
          </Typography>
        )}
      </Box>
      {resolvedAction}
    </Paper>
  );
});

export default ToastContent;
