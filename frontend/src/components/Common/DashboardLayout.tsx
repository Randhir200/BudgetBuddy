import * as React from 'react';
import { styled } from '@mui/material/styles';
import {
  Box,
  CssBaseline,
  useMediaQuery,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import SideMenu from './SideMenu';
import TopBar from './TopBar';
import MainContent from './MainContent';


const DrawerHeader = styled('div')(({ theme }) => ({
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'flex-end',
  padding: theme.spacing(0, 1),
  // necessary for content to be below app bar
  ...theme.mixins.toolbar,
}));

interface DashboardLayoutProps {
  children: React.ReactNode;
  onToggleDarkMode: () => void;
  darkMode: boolean;
}


export const DashboardLayout: React.FC<DashboardLayoutProps> = ({ children, onToggleDarkMode, darkMode }) => {
  const [desktopOpen, setDesktopOpen] = React.useState(false);
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('md'));
  const handleDrawerToggle = () => {
    if (mobile) setMobileOpen((current) => !current);
    else setDesktopOpen((current) => !current);
  };

  const handleDrawerClose = () => {
    setMobileOpen(false);
  };

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />

      {/* Topbar */}
      <TopBar onToggleDarkMode={onToggleDarkMode} darkMode={darkMode}
        handleDrawerToggle={handleDrawerToggle} open={mobile ? mobileOpen : desktopOpen} />

      {/* SideMenu  */}
      <SideMenu open={mobile ? mobileOpen : desktopOpen} handleDrawerClose={handleDrawerClose} handleDrawerToggle={handleDrawerToggle} />

      {/* Main Content */}
      <Box component="main" sx={{ flexGrow: 1, minWidth: 0, width: '100%' }}>
        <DrawerHeader />
        <MainContent mobile={mobile}>{children}</MainContent>
      </Box>
    </Box>
  );
}
