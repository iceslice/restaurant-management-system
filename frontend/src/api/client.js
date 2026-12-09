import axios from "axios";

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:8000/api",
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("token");
  if (token) config.headers.Authorization = `Token ${token}`;
  return config;
});

// An expired or invalid token sends the person back to the login page.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401 && localStorage.getItem("token")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      window.location.assign("/login");
    }
    return Promise.reject(error);
  }
);

/** Turns a DRF error response into one readable sentence. */
export function errorMessage(error) {
  if (!error.response) return "Can't reach the server. Check that the backend is running.";
  const data = error.response.data;
  if (typeof data === "string") return "Something went wrong on the server.";
  if (data?.detail) return String(data.detail);
  const parts = Object.entries(data || {}).map(([field, messages]) => {
    const text = Array.isArray(messages) ? messages.join(" ") : String(messages);
    return field === "non_field_errors" ? text : `${field.replace(/_/g, " ")}: ${text}`;
  });
  return parts.join(" ") || "Something went wrong.";
}
