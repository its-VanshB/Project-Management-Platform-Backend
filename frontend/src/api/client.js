const API_BASE = import.meta.env.VITE_API_URL || "/api/v1";

const TOKEN_KEY = "projectflow_access_token";

export const getStoredToken = () => localStorage.getItem(TOKEN_KEY);
export const setStoredToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
};

let refreshPromise = null;

async function attemptTokenRefresh() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE}/auth/refresh-token`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
    })
      .then(async (res) => {
        if (!res.ok) {
          setStoredToken(null);
          return false;
        }
        const payload = await res.json();
        if (payload?.data?.accessToken) {
          setStoredToken(payload.data.accessToken);
        }
        return true;
      })
      .catch(() => {
        setStoredToken(null);
        return false;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export class ApiClientError extends Error {
  constructor(message, statusCode, errors = []) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

async function request(endpoint, options = {}, allowRetry = true) {
  const { body, headers = {}, isFormData = false, ...rest } = options;

  const finalHeaders = { ...headers };
  const token = getStoredToken();
  if (token) {
    finalHeaders.Authorization = `Bearer ${token}`;
  }
  if (!isFormData && body !== undefined) {
    finalHeaders["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...rest,
    credentials: "include",
    headers: finalHeaders,
    body: isFormData ? body : body !== undefined ? JSON.stringify(body) : undefined,
  });

  if (
    res.status === 401 &&
    allowRetry &&
    !endpoint.startsWith("/auth/login") &&
    !endpoint.startsWith("/auth/register") &&
    !endpoint.startsWith("/auth/refresh-token")
  ) {
    const refreshed = await attemptTokenRefresh();
    if (refreshed) {
      return request(endpoint, options, false);
    }
  }

  let data = null;
  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    data = await res.json();
  } else {
    const text = await res.text();
    data = { message: text || res.statusText };
  }

  if (!res.ok) {
    const firstDetail =
      Array.isArray(data?.errors) && data.errors.length > 0
        ? Object.values(data.errors[0])[0]
        : null;
    throw new ApiClientError(
      firstDetail || data?.message || "Request failed",
      res.status,
      data?.errors || [],
    );
  }

  return data;
}

export const authApi = {
  register: (payload) =>
    request("/auth/register", { method: "POST", body: payload }),
  login: (payload) =>
    request("/auth/login", { method: "POST", body: payload }),
  logout: () => request("/auth/logout", { method: "POST" }),
  getCurrentUser: () => request("/auth/current-user", { method: "GET" }),
  updateProfile: (formData) =>
    request("/auth/profile", {
      method: "PATCH",
      body: formData,
      isFormData: true,
    }),
  changePassword: (payload) =>
    request("/auth/change-password", { method: "POST", body: payload }),
  forgotPassword: (payload) =>
    request("/auth/forgot-password", { method: "POST", body: payload }),
  resetPassword: (token, payload) =>
    request(`/auth/reset-password/${encodeURIComponent(token)}`, {
      method: "POST",
      body: payload,
    }),
  verifyEmail: (token) =>
    request(`/auth/verify-email/${encodeURIComponent(token)}`, {
      method: "GET",
    }),
  resendVerification: () =>
    request("/auth/resend-email-verification", { method: "POST" }),
};

export const projectsApi = {
  list: () => request("/projects", { method: "GET" }),
  getDashboardStats: () =>
    request("/projects/stats/dashboard", { method: "GET" }),
  getById: (projectId) =>
    request(`/projects/${projectId}`, { method: "GET" }),
  create: (payload) =>
    request("/projects", { method: "POST", body: payload }),
  update: (projectId, payload) =>
    request(`/projects/${projectId}`, { method: "PUT", body: payload }),
  remove: (projectId) =>
    request(`/projects/${projectId}`, { method: "DELETE" }),
  getMembers: (projectId) =>
    request(`/projects/${projectId}/members`, { method: "GET" }),
  addMember: (projectId, payload) =>
    request(`/projects/${projectId}/members`, {
      method: "POST",
      body: payload,
    }),
  updateMemberRole: (projectId, userId, newRole) =>
    request(`/projects/${projectId}/members/${userId}`, {
      method: "PUT",
      body: { newRole },
    }),
  removeMember: (projectId, userId) =>
    request(`/projects/${projectId}/members/${userId}`, {
      method: "DELETE",
    }),
};

export const tasksApi = {
  list: (projectId, params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([k, v]) => {
      if (v) query.set(k, v);
    });
    const qs = query.toString() ? `?${query.toString()}` : "";
    return request(`/tasks/${projectId}${qs}`, { method: "GET" });
  },
  getById: (projectId, taskId) =>
    request(`/tasks/${projectId}/t/${taskId}`, { method: "GET" }),
  create: (projectId, formData) =>
    request(`/tasks/${projectId}`, {
      method: "POST",
      body: formData,
      isFormData: true,
    }),
  update: (projectId, taskId, formData) =>
    request(`/tasks/${projectId}/t/${taskId}`, {
      method: "PUT",
      body: formData,
      isFormData: true,
    }),
  updateStatus: (projectId, taskId, status) =>
    request(`/tasks/${projectId}/t/${taskId}/status`, {
      method: "PATCH",
      body: { status },
    }),
  deleteAttachment: (projectId, taskId, attachmentId) =>
    request(`/tasks/${projectId}/t/${taskId}/attachments/${attachmentId}`, {
      method: "DELETE",
    }),
  remove: (projectId, taskId) =>
    request(`/tasks/${projectId}/t/${taskId}`, { method: "DELETE" }),
  createSubTask: (projectId, taskId, title) =>
    request(`/tasks/${projectId}/t/${taskId}/subtasks`, {
      method: "POST",
      body: { title },
    }),
  updateSubTask: (projectId, subTaskId, payload) =>
    request(`/tasks/${projectId}/st/${subTaskId}`, {
      method: "PUT",
      body: payload,
    }),
  deleteSubTask: (projectId, subTaskId) =>
    request(`/tasks/${projectId}/st/${subTaskId}`, { method: "DELETE" }),
};

export const notesApi = {
  list: (projectId) => request(`/notes/${projectId}`, { method: "GET" }),
  create: (projectId, payload) =>
    request(`/notes/${projectId}`, { method: "POST", body: payload }),
  update: (projectId, noteId, payload) =>
    request(`/notes/${projectId}/n/${noteId}`, {
      method: "PUT",
      body: payload,
    }),
  remove: (projectId, noteId) =>
    request(`/notes/${projectId}/n/${noteId}`, { method: "DELETE" }),
};
