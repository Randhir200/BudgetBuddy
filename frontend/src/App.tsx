import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import Insight from "./pages/Insight";
import { DashboardLayout } from "./components/Common/DashboardLayout";
import React, { useState, useMemo } from "react";
import { createTheme, CssBaseline, ThemeProvider } from "@mui/material";
import Expense from "./pages/Expense";
import Login from "./pages/Login";
import Signup from "./pages/Signup";
import AuthCallback from "./pages/AuthCallback";
import PageNotFound from "./pages/PageNotFound";
import PrivateRoute from "./components/Common/PrivateRoute";
import Income from "./pages/Income";
import ExpenseType from "./pages/ExpenseType";
import { SnackbarProvider } from "notistack";
import ToastContent from "./components/Common/ToastContent";

const App: React.FC = () => {
  const [darkMode, setDarkMode] = useState(false);

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: darkMode ? "dark" : "light",
          primary: { main: darkMode ? "#818CF8" : "#007AFF", light: darkMode ? "#A5B4FC" : "#5AC8FA", dark: darkMode ? "#6366F1" : "#005FCC", contrastText: "#FFFFFF" },
          secondary: { main: darkMode ? "#A78BFA" : "#AF52DE" },
          success: { main: darkMode ? "#34D399" : "#248A3D" },
          warning: { main: darkMode ? "#FBBF24" : "#B25000" },
          error: { main: darkMode ? "#F87171" : "#D70015" },
          background: darkMode ? { default: "#111827", paper: "#1F2937" } : { default: "#F5F5F7", paper: "#FFFFFF" },
          text: darkMode ? { primary: "#F3F4F6", secondary: "#A1A1AA" } : { primary: "#1D1D1F", secondary: "#6E6E73" },
          divider: darkMode ? "rgba(255,255,255,0.10)" : "rgba(29,29,31,0.10)",
          action: { hover: darkMode ? 'rgba(255,255,255,.08)' : 'rgba(29,29,31,.045)', selected: darkMode ? 'rgba(129,140,248,.18)' : 'rgba(0,122,255,.10)' },
        },
        shape: { borderRadius: 14 },
        typography: {
          fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", sans-serif',
          h1: { fontWeight: 700, letterSpacing: '-0.045em' },
          h2: { fontWeight: 700, letterSpacing: '-0.04em' },
          h3: { fontWeight: 700, letterSpacing: '-0.035em' },
          h4: { fontWeight: 700, letterSpacing: '-0.03em' },
          h5: { fontWeight: 700, letterSpacing: '-0.025em' },
          h6: { fontWeight: 650, letterSpacing: '-0.02em' },
          button: { textTransform: "none", fontWeight: 600, letterSpacing: '-0.01em' },
        },
        components: {
          MuiCssBaseline: {
            styleOverrides: {
              body: { backgroundColor: darkMode ? '#111827' : '#F5F5F7' },
              '*, *::before, *::after': { boxSizing: 'border-box' },
              '::selection': { backgroundColor: darkMode ? 'rgba(129,140,248,.38)' : 'rgba(0,122,255,.20)' },
            },
          },
          MuiButton: {
            styleOverrides: {
              root: { minHeight: 40, borderRadius: 999, paddingInline: 18, boxShadow: 'none', transition: 'background-color 180ms ease, box-shadow 180ms ease, transform 180ms ease', '&:active': { transform: 'scale(.98)' } },
              contained: { '&:hover': { boxShadow: darkMode ? '0 5px 16px rgba(129,140,248,.24)' : '0 5px 16px rgba(0,122,255,.20)' } },
              outlined: { borderColor: darkMode ? 'rgba(255,255,255,.22)' : 'rgba(29,29,31,.18)' },
              sizeSmall: { minHeight: 34, paddingInline: 14 },
            },
          },
          MuiIconButton: { styleOverrides: { root: { borderRadius: 999, transition: 'background-color 160ms ease, transform 160ms ease', '&:active': { transform: 'scale(.94)' } } } },
          MuiPaper: { styleOverrides: { rounded: { borderRadius: 18 }, elevation1: { boxShadow: darkMode ? '0 2px 12px rgba(0,0,0,.24)' : '0 2px 12px rgba(29,29,31,.06)' } } },
          MuiCard: { styleOverrides: { root: { borderRadius: 20, border: `1px solid ${darkMode ? 'rgba(255,255,255,.08)' : 'rgba(29,29,31,.06)'}`, boxShadow: 'none', backgroundImage: 'none' } } },
          MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 12, backgroundColor: darkMode ? 'rgba(255,255,255,.035)' : 'rgba(255,255,255,.72)', transition: 'box-shadow 160ms ease, border-color 160ms ease', '&.Mui-focused': { boxShadow: `0 0 0 3px ${darkMode ? 'rgba(129,140,248,.24)' : 'rgba(0,122,255,.14)'}` } }, notchedOutline: { borderColor: darkMode ? 'rgba(255,255,255,.14)' : 'rgba(29,29,31,.14)' } } },
          MuiAppBar: { styleOverrides: { root: { backgroundColor: darkMode ? 'rgba(31,41,55,.88)' : 'rgba(234,242,255,.88)', color: darkMode ? '#F3F4F6' : '#183153', backgroundImage: 'none', boxShadow: 'none', borderBottom: `1px solid ${darkMode ? 'rgba(255,255,255,.10)' : 'rgba(24,49,83,.10)'}`, backdropFilter: 'saturate(180%) blur(20px)', WebkitBackdropFilter: 'saturate(180%) blur(20px)' } } },
          MuiDrawer: { styleOverrides: { paper: { backgroundColor: darkMode ? '#1F2937' : 'rgba(255,255,255,.92)', backgroundImage: 'none', borderColor: darkMode ? 'rgba(255,255,255,.10)' : 'rgba(29,29,31,.08)', backdropFilter: 'saturate(180%) blur(18px)' } } },
          MuiChip: { styleOverrides: { root: { borderRadius: 999, fontWeight: 600 }, outlined: { borderColor: darkMode ? 'rgba(255,255,255,.18)' : 'rgba(29,29,31,.12)' } } },
          MuiAlert: { styleOverrides: { root: { borderRadius: 14, alignItems: 'center' } } },
          MuiDialog: { styleOverrides: { paper: { borderRadius: 20, backgroundImage: 'none', boxShadow: darkMode ? '0 24px 80px rgba(0,0,0,.45)' : '0 24px 80px rgba(29,29,31,.18)' } } },
          MuiTooltip: { styleOverrides: { tooltip: { borderRadius: 8, fontSize: '0.75rem', fontWeight: 550, backgroundColor: darkMode ? '#374151' : '#1D1D1F' } } },
          MuiLinearProgress: { styleOverrides: { root: { height: 4, borderRadius: 99 }, bar: { borderRadius: 99 } } },
          MuiTableHead: { styleOverrides: { root: { backgroundColor: darkMode ? 'rgba(255,255,255,.035)' : 'rgba(29,29,31,.025)' } } },
        },
        mixins: {
          toolbar: {
            minHeight: "50px",
          },
        },
      }),
    [darkMode]
  );

  const toggleDarkMode = () => {
    setDarkMode(!darkMode);
  };

  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <SnackbarProvider maxSnack={3} autoHideDuration={2800}
        anchorOrigin={{ vertical: 'top', horizontal: 'right' }}
        dense
        preventDuplicate
        Components={{ default: ToastContent, success: ToastContent, error: ToastContent, warning: ToastContent, info: ToastContent }}
        SnackbarProps={{ className: 'app-toast' }}>
        <Router>
          <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/auth/callback" element={<AuthCallback />} />
          <Route path="/signup" element={<Signup />} />
          <Route path="*" element={<PageNotFound />} />
          <Route
            path="/"
            element={
              <PrivateRoute>
                <DashboardLayout
                  onToggleDarkMode={toggleDarkMode}
                  darkMode={darkMode}
                >
                  <Insight />
                </DashboardLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/expense"
            element={
              <PrivateRoute>
                <DashboardLayout
                  onToggleDarkMode={toggleDarkMode}
                  darkMode={darkMode}
                >
                  <Expense />
                </DashboardLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/expenseType"
            element={
              <PrivateRoute>
                <DashboardLayout
                  onToggleDarkMode={toggleDarkMode}
                  darkMode={darkMode}
                >
                  <ExpenseType />
                </DashboardLayout>
              </PrivateRoute>
            }
          />
          <Route
            path="/income"
            element={
              <PrivateRoute>
                <DashboardLayout
                  onToggleDarkMode={toggleDarkMode}
                  darkMode={darkMode}
                >
                  <Income />
                </DashboardLayout>
              </PrivateRoute>
            }
          />
          </Routes>
        </Router>
      </SnackbarProvider>
    </ThemeProvider>
  );
};

export default App;
