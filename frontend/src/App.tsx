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

const App: React.FC = () => {
  const [darkMode, setDarkMode] = useState(false);

  const theme = useMemo(
    () =>
      createTheme({
        palette: {
          mode: darkMode ? "dark" : "light",
          primary: { main: darkMode ? "#818CF8" : "#4F46E5", light: darkMode ? "#A5B4FC" : "#818CF8", dark: darkMode ? "#6366F1" : "#3730A3", contrastText: darkMode ? "#111827" : "#FFFFFF" },
          secondary: { main: darkMode ? "#A78BFA" : "#7C3AED" },
          success: { main: darkMode ? "#34D399" : "#059669" },
          warning: { main: darkMode ? "#FBBF24" : "#D97706" },
          error: { main: darkMode ? "#F87171" : "#DC2626" },
          background: darkMode ? { default: "#111827", paper: "#1F2937" } : { default: "#F6F7FB", paper: "#FFFFFF" },
          text: darkMode ? { primary: "#F3F4F6", secondary: "#A1A1AA" } : { primary: "#172033", secondary: "#64748B" },
          divider: darkMode ? "rgba(255,255,255,0.10)" : "#E5E7EB",
        },
        shape: { borderRadius: 10 },
        typography: {
          fontFamily: 'Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
          button: { textTransform: "none", fontWeight: 650 },
        },
        components: {
          MuiButton: {
            styleOverrides: {
              root: { minHeight: 40, borderRadius: 10, paddingInline: 16, boxShadow: "none", transition: "background-color 160ms ease, box-shadow 160ms ease, transform 160ms ease", '&:active': { transform: "translateY(1px)" } },
              contained: { '&:hover': { boxShadow: darkMode ? "0 4px 12px rgba(0,0,0,0.28)" : "0 4px 12px rgba(79,70,229,0.22)" } },
              sizeSmall: { minHeight: 34, paddingInline: 12, borderRadius: 9 },
            },
          },
          MuiIconButton: { styleOverrides: { root: { borderRadius: 10 } } },
          MuiPaper: { styleOverrides: { rounded: { borderRadius: 12 } } },
          MuiOutlinedInput: { styleOverrides: { root: { borderRadius: 10 } } },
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
    </ThemeProvider>
  );
};

export default App;
