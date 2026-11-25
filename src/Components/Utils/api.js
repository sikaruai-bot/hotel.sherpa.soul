// Lightweight modern native fetch API client (Zero axios bundle overhead)
const BASE_URL = import.meta.env.VITE_API_BASE_URL || "/api";

const api = {
  get: async (url, config = {}) => {
    const fullUrl = url.startsWith("http") ? url : `${BASE_URL}${url.startsWith("/") ? url : "/" + url}`;
    const res = await fetch(fullUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        ...(config.headers || {}),
      },
      ...config,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error(data?.message || `HTTP error ${res.status}`);
      err.response = { status: res.status, data };
      throw err;
    }
    return { data, status: res.status, headers: res.headers };
  },

  post: async (url, body, config = {}) => {
    const fullUrl = url.startsWith("http") ? url : `${BASE_URL}${url.startsWith("/") ? url : "/" + url}`;
    const res = await fetch(fullUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(config.headers || {}),
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
      ...config,
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      const err = new Error(data?.message || `HTTP error ${res.status}`);
      err.response = { status: res.status, data };
      throw err;
    }
    return { data, status: res.status, headers: res.headers };
  },
};

export default api;
