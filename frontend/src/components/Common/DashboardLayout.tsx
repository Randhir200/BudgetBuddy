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
  const theme = useTheme();
  const narrowScreen = useMediaQuery(theme.breakpoints.down('md'));
  const touchScreen = useMediaQuery('(pointer: coarse)');
  const mobile = narrowScreen || touchScreen;
  const handleDrawerToggle = () => {
    setDesktopOpen((current) => !current);
  };

  return (
    <Box sx={{ display: 'flex' }}>
      <CssBaseline />

      {/* Topbar */}
      <TopBar onToggleDarkMode={onToggleDarkMode} darkMode={darkMode}
        handleDrawerToggle={handleDrawerToggle} open={mobile ? false : desktopOpen} mobile={mobile} />

      {/* SideMenu  */}
      <SideMenu open={mobile ? false : desktopOpen} handleDrawerToggle={handleDrawerToggle} mobile={mobile} />

      {/* Main Content */}
      <Box component="main" sx={{ flex: '1 1 0%', minWidth: 0, width: 'auto', maxWidth: '100%' }}>
        <DrawerHeader />
        <MainContent mobile={mobile}>{children}</MainContent>
      </Box>
    </Box>
  );
}
