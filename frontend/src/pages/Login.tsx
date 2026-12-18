import React from "react";
import { Button, Paper, Stack, Typography } from "@mui/material";
import GoogleIcon from "@mui/icons-material/Google";
import { startGoogleLogin } from "../configs/apiClient";

const Login: React.FC = () => {
  return (
    <Stack
      minHeight="100vh"
      alignItems="center"
      justifyContent="center"
      sx={{ backgroundColor: "background.default", px: 2, py: 4 }}
    >
      <Paper elevation={0} sx={{ width: "100%", maxWidth: 400, p: { xs: 3, sm: 4 }, border: '1px solid', borderColor: 'divider', borderRadius: 5, boxShadow: '0 20px 60px rgba(29,29,31,.08)' }}>
        <Stack spacing={3}>
          <Stack spacing={1}>
            <Typography variant="h4" fontWeight={700}>
              ETracker
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Sign in with Google to continue.
            </Typography>
          </Stack>

          <Button
            fullWidth
            size="large"
            variant="contained"
            startIcon={<GoogleIcon />}
            onClick={startGoogleLogin}
          >
            Continue with Google
          </Button>
        </Stack>
      </Paper>
    </Stack>
  );
};

export default Login;
