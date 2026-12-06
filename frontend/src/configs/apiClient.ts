import axios from "axios";
import { apiBaseUrl } from "./apiURLs";

export const getAuthToken = () => localStorage.getItem("auth-token");

export const apiClient = axios.create({
  baseURL: apiBaseUrl,
});

apiClient.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export const startGoogleLogin = () => {
  window.location.href = `${apiBaseUrl}/auth/google/login`;
};

export const startGmailConnect = () => {
  const token = getAuthToken();
  if (!token) return;

  window.location.href = `${apiBaseUrl}/auth/google/connect?token=${encodeURIComponent(token)}`;
};

export const getGmailStatus = () => {
  return apiClient.get("/gmail/status");
};

export const syncGmailNow = () => {
  return apiClient.get("/gmail/sync-now");
};
