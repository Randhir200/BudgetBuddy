import React from "react";
import { styled, useTheme, Theme, CSSObject } from '@mui/material/styles';
import { List, ListItem, ListItemIcon, ListItemText, IconButton, Divider, ListItemButton, Tooltip, Typography } from "@mui/material";
import MuiDrawer from '@mui/material/Drawer';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import SettingsIcon from '@mui/icons-material/Settings';
import InsightsIcon from '@mui/icons-material/Insights';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { NavLink } from "react-router-dom";

interface SideMenuProps { open: boolean; handleDrawerToggle: () => void; mobile: boolean; }
const drawerWidth = 240;
const openedMixin = (theme: Theme): CSSObject => ({ width: drawerWidth, transition: theme.transitions.create('width', { easing: theme.transitions.easing.sharp, duration: theme.transitions.duration.enteringScreen }), overflowX: 'hidden' });
const closedMixin = (theme: Theme): CSSObject => ({ transition: theme.transitions.create('width', { easing: theme.transitions.easing.sharp, duration: theme.transitions.duration.leavingScreen }), overflowX: 'hidden', width: 64 });
const Drawer = styled(MuiDrawer, { shouldForwardProp: (prop) => prop !== 'open' && prop !== 'mobile' })<{ open: boolean; mobile: boolean }>(({ theme, open, mobile }) => ({
  width: mobile ? '100%' : open ? drawerWidth : 64,
  flexShrink: 0,
  whiteSpace: 'nowrap',
  boxSizing: 'border-box',
  ...(mobile ? {
    position: 'fixed',
    left: 0,
    right: 0,
    bottom: 0,
    top: 'auto',
    width: '100%',
    height: 68,
    zIndex: theme.zIndex.appBar,
  } : open ? openedMixin(theme) : closedMixin(theme)),
  '& .MuiDrawer-paper': {
    boxSizing: 'border-box',
    ...(mobile ? {
      position: 'fixed',
      top: 'auto',
      left: 0,
      right: 0,
      bottom: 0,
      width: '100%',
      height: 'calc(68px + env(safe-area-inset-bottom))',
      borderRight: 0,
      borderTop: '1px solid',
      borderColor: 'divider',
      paddingBottom: 'env(safe-area-inset-bottom)',
    } : open ? openedMixin(theme) : closedMixin(theme)),
  },
}));
const DrawerHeader = styled('div')(({ theme }) => ({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: theme.spacing(0, 1.5), ...theme.mixins.toolbar }));
const items = [
  { text: 'Overview', path: '/', icon: <InsightsIcon /> },
  { text: 'Expenses', path: '/expense', icon: <ReceiptLongIcon /> },
  { text: 'Income', path: '/income', icon: <AccountBalanceWalletIcon /> },
  { text: 'Categories', path: '/expenseType', icon: <SettingsIcon /> },
];

const SideMenu: React.FC<SideMenuProps> = ({ open, handleDrawerToggle, mobile }) => {
  const theme = useTheme();
  return <Drawer
    mobile={mobile}
    variant="permanent"
    open={open || mobile}
    PaperProps={{ elevation: 0 }}
  >
    {!mobile && <DrawerHeader>
      {open && !mobile && <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: 1 }}>WORKSPACE</Typography>}
      <IconButton onClick={handleDrawerToggle} aria-label={open ? 'Collapse navigation' : 'Expand navigation'}>
        {open
          ? (theme.direction === 'rtl' ? <ChevronRightIcon /> : <ChevronLeftIcon />)
          : (theme.direction === 'rtl' ? <ChevronLeftIcon /> : <ChevronRightIcon />)}
      </IconButton>
    </DrawerHeader>}
    {!mobile && <Divider />}
    <List sx={{
      width: '100%',
      boxSizing: 'border-box',
      px: mobile ? 1 : 1.25,
      py: mobile ? 0.5 : 1.5,
      display: 'flex',
      flexDirection: mobile ? 'row' : 'column',
      alignItems: 'center',
      justifyContent: mobile ? 'space-around' : 'flex-start',
      height: mobile ? '100%' : 'auto',
    }}>
      {items.map((item) => <ListItem key={item.text} disablePadding sx={{ display: 'block', width: mobile ? 'auto' : '100%', flex: mobile ? 1 : 'initial', mb: mobile ? 0 : 0.5 }}>
        <Tooltip title={!open || mobile ? item.text : ''} placement={mobile ? 'top' : 'right'}>
          <ListItemButton component={NavLink} to={item.path} end={item.path === '/'} aria-label={item.text} sx={{ width: '100%', minHeight: 48, px: open && !mobile ? 1.5 : 0, justifyContent: open && !mobile ? 'flex-start' : 'center', borderRadius: 2, color: 'text.secondary', boxSizing: 'border-box', '&.active': { color: 'primary.main', bgcolor: 'action.selected', '& .MuiListItemIcon-root': { color: 'primary.main' } }, '&:hover': { bgcolor: 'action.hover' } }}>
            <ListItemIcon sx={{ minWidth: open && !mobile ? 40 : 0, justifyContent: 'center', mr: open && !mobile ? 1.5 : 0, color: 'inherit' }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.text} sx={{ display: open && !mobile ? 'block' : 'none' }} primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: 600 }} />
          </ListItemButton>
        </Tooltip>
      </ListItem>)}
    </List>
  </Drawer>;
};

export default SideMenu;
