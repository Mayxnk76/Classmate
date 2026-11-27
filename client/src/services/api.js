import axios from 'axios';

const baseURL = import.meta.env.VITE_API_URL ? `${import.meta.env.VITE_API_URL}/api` : '/api';

const api = axios.create({
  baseURL,
  withCredentials: true, // send/receive the HttpOnly session cookie
});

/** Extract the server's error message for consistent failure handling. */
export const getErrorMessage = (err, fallback = 'Something went wrong. Please try again.') =>
  err?.response?.data?.message || (err?.request && !err?.response ? 'Cannot reach the server. Check your internet connection.' : fallback);

export default api;
