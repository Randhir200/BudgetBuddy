import React from "react";
import { styled, useTheme, Theme, CSSObject } from '@mui/material/styles';
import { List, ListItem, ListItemIcon, ListItemText, IconButton, Divider, ListItemButton, Tooltip, Typography, useMediaQuery, Box } from "@mui/material";
import MuiDrawer from '@mui/material/Drawer';
import ReceiptLongIcon from '@mui/icons-material/ReceiptLong';
import SettingsIcon from '@mui/icons-material/Settings';
import InsightsIcon from '@mui/icons-material/Insights';
import AccountBalanceWalletIcon from '@mui/icons-material/AccountBalanceWallet';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import { NavLink } from "react-router-dom";

interface SideMenuProps { open: boolean; handleDrawerClose: () => void; handleDrawerToggle: () => void; }
const drawerWidth = 240;
const openedMixin = (theme: Theme): CSSObject => ({ width: drawerWidth, transition: theme.transitions.create('width', { easing: theme.transitions.easing.sharp, duration: theme.transitions.duration.enteringScreen }), overflowX: 'hidden' });
const closedMixin = (theme: Theme): CSSObject => ({ transition: theme.transitions.create('width', { easing: theme.transitions.easing.sharp, duration: theme.transitions.duration.leavingScreen }), overflowX: 'hidden', width: 64 });
const Drawer = styled(MuiDrawer, { shouldForwardProp: (prop) => prop !== 'open' && prop !== 'mobile' })<{ open: boolean; mobile: boolean }>(({ theme, open, mobile }) => ({
  width: mobile ? drawerWidth : open ? drawerWidth : 64,
  flexShrink: 0,
  whiteSpace: 'nowrap',
  boxSizing: 'border-box',
  ...(mobile ? {} : open ? openedMixin(theme) : closedMixin(theme)),
  '& .MuiDrawer-paper': {
    boxSizing: 'border-box',
    ...(mobile ? { width: drawerWidth } : open ? openedMixin(theme) : closedMixin(theme)),
  },
}));
const DrawerHeader = styled('div')(({ theme }) => ({ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: theme.spacing(0, 1.5), ...theme.mixins.toolbar }));
const items = [
  { text: 'Overview', path: '/', icon: <InsightsIcon /> },
  { text: 'Expenses', path: '/expense', icon: <ReceiptLongIcon /> },
  { text: 'Income', path: '/income', icon: <AccountBalanceWalletIcon /> },
  { text: 'Categories', path: '/expenseType', icon: <SettingsIcon /> },
];

const SideMenu: React.FC<SideMenuProps> = ({ open, handleDrawerClose, handleDrawerToggle }) => {
  const theme = useTheme();
  const mobile = useMediaQuery(theme.breakpoints.down('md'));
  return <Drawer
    mobile={mobile}
    variant={mobile ? 'temporary' : 'permanent'}
    open={open}
    onClose={handleDrawerClose}
    ModalProps={{ keepMounted: true }}
    PaperProps={{ elevation: mobile ? 16 : 0 }}
  >
    <DrawerHeader>
      {open && !mobile && <Typography variant="overline" color="text.secondary" sx={{ fontWeight: 700, letterSpacing: 1 }}>WORKSPACE</Typography>}
      {mobile ? (
        <Box sx={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <Typography variant="subtitle2" sx={{ fontWeight: 750 }}>Navigation</Typography>
          <IconButton onClick={handleDrawerClose} aria-label="Close navigation"><ChevronLeftIcon /></IconButton>
        </Box>
      ) : (
        <IconButton onClick={handleDrawerToggle} aria-label={open ? 'Collapse navigation' : 'Expand navigation'}>
          {open
            ? (theme.direction === 'rtl' ? <ChevronRightIcon /> : <ChevronLeftIcon />)
            : (theme.direction === 'rtl' ? <ChevronLeftIcon /> : <ChevronRightIcon />)}
        </IconButton>
      )}
    </DrawerHeader>
    <Divider />
    <List sx={{ width: '100%', boxSizing: 'border-box', px: 1.25, py: 1.5 }}>
      {items.map((item) => <ListItem key={item.text} disablePadding sx={{ display: 'block', width: '100%', mb: 0.5 }}>
        <Tooltip title={!open && !mobile ? item.text : ''} placement="right">
          <ListItemButton component={NavLink} to={item.path} end={item.path === '/'} onClick={mobile ? handleDrawerClose : undefined} sx={{ width: '100%', minHeight: 48, px: open || mobile ? 1.5 : 0, justifyContent: open || mobile ? 'flex-start' : 'center', borderRadius: 2, color: 'text.secondary', boxSizing: 'border-box', '&.active': { color: 'primary.main', bgcolor: 'action.selected', '& .MuiListItemIcon-root': { color: 'primary.main' } }, '&:hover': { bgcolor: 'action.hover' } }}>
            <ListItemIcon sx={{ minWidth: open || mobile ? 40 : 0, justifyContent: 'center', mr: open || mobile ? 1.5 : 0, color: 'inherit' }}>{item.icon}</ListItemIcon>
            <ListItemText primary={item.text} sx={{ display: open || mobile ? 'block' : 'none' }} primaryTypographyProps={{ fontSize: '0.9rem', fontWeight: 600 }} />
          </ListItemButton>
        </Tooltip>
      </ListItem>)}
    </List>
  </Drawer>;
};

export default SideMenu;
