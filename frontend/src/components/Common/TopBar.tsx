import React, { useEffect, useState } from "react";
import MuiAppBar, { AppBarProps as MuiAppBarProps } from '@mui/material/AppBar';
import { styled } from '@mui/material/styles';
import {
  Toolbar,
  IconButton,
  Typography,
  Button,
  CircularProgress,
  Tooltip,
  useMediaQuery,
  Box,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import MarkEmailReadIcon from "@mui/icons-material/MarkEmailRead";
import SyncIcon from "@mui/icons-material/Sync";
import LightModeIcon from "@mui/icons-material/LightMode";
import DarkModeIcon from "@mui/icons-material/DarkMode";
import AccountCircleIcon from "@mui/icons-material/AccountCircle";
import { useTheme } from '@mui/material/styles';
import { useNavigate } from "react-router-dom";
import { getGmailStatus, startGmailConnect, syncGmailNow } from "../../configs/apiClient";
import { useSnackbar } from "notistack";

  const drawerWidth = 240;

interface GmailStatus {
  connected: boolean;
  googleEmail: string | null;
  lastSyncedAtSeconds: number | null;
  lastError: string | null;
}


interface TopBarProps {
  open: boolean;
  handleDrawerToggle: () => void;
  onToggleDarkMode: () => void;
  darkMode: boolean;
}


interface AppBarProps extends MuiAppBarProps {
  open?: boolean;
}

const AppBar = styled(MuiAppBar, {
  shouldForwardProp: (prop) => prop !== 'open',
})<AppBarProps>(({ theme, open }) => ({
  zIndex: theme.zIndex.drawer + 1,
  transition: theme.transitions.create(['width', 'margin'], {
    easing: theme.transitions.easing.sharp,
    duration: theme.transitions.duration.leavingScreen,
  }),
  [theme.breakpoints.up('md')]: open ? {
    marginLeft: drawerWidth,
    width: `calc(100% - ${drawerWidth}px)`,
    transition: theme.transitions.create(['width', 'margin'], {
      easing: theme.transitions.easing.sharp,
      duration: theme.transitions.duration.enteringScreen,
    }),
  } : {},
}));


const TopBar: React.FC<TopBarProps> = ({
  open,
  handleDrawerToggle,
  darkMode,
  onToggleDarkMode
}) => {
  const navigate = useNavigate();
  const { enqueueSnackbar } = useSnackbar();
  const theme = useTheme();
  const compact = useMediaQuery(theme.breakpoints.down('sm'));
  const mobile = useMediaQuery(theme.breakpoints.down('md'));
  const email = localStorage.getItem('userEmail');
  const [gmailStatus, setGmailStatus] = useState<GmailStatus | null>(null);
  const [gmailLoading, setGmailLoading] = useState(false);
  const [gmailStatusLoading, setGmailStatusLoading] = useState(true);

  useEffect(() => {
    let active = true;

    setGmailStatusLoading(true);
    getGmailStatus()
      .then((response) => {
        if (active) setGmailStatus(response.data.data);
      })
      .catch(() => {
        if (active) setGmailStatus(null);
      })
      .finally(() => {
        if (active) setGmailStatusLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleLogout = () => {
    localStorage.removeItem("auth-token");
    localStorage.removeItem("userId");
    localStorage.removeItem("userEmail");
    navigate("/login");
  };

  const handleGmailClick = async () => {
    if (!gmailStatus?.connected) {
      startGmailConnect();
      return;
    }

    try {
      setGmailLoading(true);
      const response = await syncGmailNow();
      const { saved = 0, skipped = 0, lastSyncedAtSeconds = null } = response.data;
      setGmailStatus((current) => current
        ? { ...current, lastSyncedAtSeconds, lastError: null }
        : current
      );
      enqueueSnackbar(`Gmail synced: ${saved} saved, ${skipped} skipped`, { variant: "success" });
    } catch (error: unknown) {
      const responseError = error as { response?: { data?: { error?: string } } };
      const message = responseError.response?.data?.error || "Gmail sync failed";
      enqueueSnackbar(message, { variant: "error" });
      setGmailStatus((current) => current ? { ...current, lastError: message } : current);
    } finally {
      setGmailLoading(false);
    }
  };

  const gmailTooltip = gmailStatus?.connected
    ? `Sync Gmail${gmailStatus.googleEmail ? ` (${gmailStatus.googleEmail})` : ""}`
    : "Connect Gmail";

  return (
    <AppBar position="fixed" open={open}>
    <Toolbar sx={{ display: "flex", justifyContent: "space-between", minHeight: '60px !important', px: { xs: 1, sm: 2.5 }, position: 'relative' }}>
      <Box sx={{ display: 'flex', alignItems: 'center', minWidth: 40, zIndex: 1 }}>
        {(mobile || !open) && <IconButton color="inherit" aria-label={open && mobile ? 'Close navigation' : 'Open navigation'} aria-expanded={mobile ? open : undefined} onClick={handleDrawerToggle} edge="start" sx={{ mr: 0.25, minWidth: 48, minHeight: 48, touchAction: 'manipulation' }}><MenuIcon /></IconButton>}
      </Box>
      <Typography variant={compact ? 'subtitle1' : 'h6'} noWrap component="div" sx={{ fontWeight: 800, letterSpacing: '-0.03em', position: { xs: 'absolute', sm: 'static' }, left: { xs: '50%', sm: 'auto' }, transform: { xs: 'translateX(-50%)', sm: 'none' }, whiteSpace: 'nowrap' }}>
        Capital Care
      </Typography>
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: { xs: 0, sm: 0.75 }, minWidth: 40, zIndex: 1 }}>
        <Tooltip title={gmailTooltip}>
          <span>
            <Button
              color="inherit"
              size="small"
              startIcon={
                gmailLoading || gmailStatusLoading
                  ? <CircularProgress color="inherit" size={16} />
                  : gmailStatus?.connected
                    ? <SyncIcon />
                    : <MarkEmailReadIcon />
              }
              onClick={handleGmailClick}
              disabled={gmailLoading || gmailStatusLoading}
            >
              {!compact && (gmailStatusLoading ? "Gmail" : gmailStatus?.connected ? "Sync Gmail" : "Connect Gmail")}
            </Button>
          </span>
        </Tooltip>
        <Tooltip title={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}>
          <IconButton color="inherit" onClick={onToggleDarkMode} aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'} size="small">
            {darkMode ? <DarkModeIcon /> : <LightModeIcon />}
          </IconButton>
        </Tooltip>
        <Tooltip title={email ? `${email} · Log out` : 'Log out'}>
          <IconButton color="inherit" onClick={handleLogout} aria-label="Log out" size="small"><AccountCircleIcon /></IconButton>
        </Tooltip>
      </Box>
    </Toolbar>
  </AppBar>
  );
};

export default TopBar;
