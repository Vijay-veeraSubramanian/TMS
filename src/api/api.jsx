// ==========================================================================
// Axios API Instance
// Single configured Axios client used across the entire application.
// Handles base URL, auth token injection, timeouts and global error handling.
// ==========================================================================

import axios from "axios";
import Swal from "sweetalert2";

// Base URL is read from the environment so it can differ between
// local development, staging and production builds.
const BASE_URL = import.meta.env.VITE_API_BASE_URL || "https://api.example.com/v1";

const api = axios.create({
  baseURL: BASE_URL,
  timeout: 30000,
  headers: {
    "Content-Type": "application/json",
    Accept: "application/json",
  },
});

// --------------------------------------------------------------------------
// Request Interceptor
// Attaches the auth token (if present) to every outgoing request.
// --------------------------------------------------------------------------
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("tms_auth_token");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// --------------------------------------------------------------------------
// Response Interceptor
// Unwraps successful responses and centralizes error handling
// (auth expiry, network errors, server errors) in one place.
// --------------------------------------------------------------------------
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response) {
      const { status, data } = error.response;

      switch (status) {
        case 401:
          // Session expired / not authenticated — clear token and redirect to login.
          localStorage.removeItem("tms_auth_token");
          Swal.fire({
            icon: "warning",
            title: "Session Expired",
            text: "Please log in again to continue.",
            confirmButtonColor: "#0F4C81",
          }).then(() => {
            window.location.href = "/login";
          });
          break;

        case 403:
          Swal.fire({
            icon: "error",
            title: "Access Denied",
            text: "You do not have permission to perform this action.",
            confirmButtonColor: "#0F4C81",
          });
          break;

        case 404:
          console.error("API Error 404: Resource not found", data);
          break;

        case 500:
          Swal.fire({
            icon: "error",
            title: "Server Error",
            text: "Something went wrong on our end. Please try again later.",
            confirmButtonColor: "#0F4C81",
          });
          break;

        default:
          console.error(`API Error ${status}:`, data);
      }
    } else if (error.request) {
      // Request was made but no response received (network/timeout issue).
      Swal.fire({
        icon: "error",
        title: "Network Error",
        text: "Unable to reach the server. Please check your connection.",
        confirmButtonColor: "#0F4C81",
      });
    } else {
      console.error("API Setup Error:", error.message);
    }

    return Promise.reject(error);
  }
);

export default api;
