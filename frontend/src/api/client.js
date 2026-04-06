import axios from "axios";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:8000";

const api = axios.create({
  baseURL: API_BASE,
  headers: { "Content-Type": "application/json" },
});

// Attach JWT to every request
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("access_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Handle 401 globally — redirect to login
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.clear();
      window.location.href = "/login";
    }
    return Promise.reject(error);
  }
);

export default api;

// ── Auth endpoints ─────────────────────────────────────────────────────────

export const authApi = {
  login: (user_id, password) =>
    api.post("/auth/login", { user_id, password }),

  me: () => api.get("/auth/me"),

  changePassword: (current_password, new_password) =>
    api.post("/auth/change-password", { current_password, new_password }),

  resetPassword: (user_id) =>
    api.post("/auth/reset-password", { user_id }),
};
