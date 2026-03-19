// ─── Backend API Utility ─────────────────────────────────────────────────────
// Central place to configure the backend base URL.
// Change this one variable if the backend URL changes (e.g. deployed to a server).

export const API_BASE = import.meta.env.VITE_API_URL || "/api";

/**
 * Make an API call to the LOC8W1 backend.
 */
export async function apiCall(method = "GET", path = "/", body = null, token = null) {
    const headers = { "Content-Type": "application/json" };
    if (token) headers["Authorization"] = `Bearer ${token}`;

    const options = { method, headers };
    if (body && method !== "GET") options.body = JSON.stringify(body);

    const res = await fetch(`${API_BASE}${path}`, options);
    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.error || `Request failed with status ${res.status}`);
    }
    return data;
}

// ─── Local Auth Token Helpers ────────────────────────────────────────────────
export const getToken = () => localStorage.getItem("jwt_token");
export const getUser = () => { try { return JSON.parse(localStorage.getItem("jwt_user")); } catch { return null; } };
export const saveAuth = (token, user) => { localStorage.setItem("jwt_token", token); localStorage.setItem("jwt_user", JSON.stringify(user)); };
export const clearAuth = () => { localStorage.removeItem("jwt_token"); localStorage.removeItem("jwt_user"); };
export const isLoggedIn = () => !!getToken();

// ─── AUTH ────────────────────────────────────────────────────────────────────
export const authApi = {
    /**
     * Register a new user. Returns { token, user }.
     * body: { name, email?, phone_number?, password, role, language_preference? }
     */
    register: (body) => apiCall("POST", "/users/register", body),

    /**
     * Login. Returns { token, user }.
     * body: { email? OR phone_number, password }
     */
    login: (body) => apiCall("POST", "/users/login", body),

    /**
     * Get current user from stored token.
     */
    me: () => apiCall("GET", "/users/me", null, getToken()),

    /**
     * Clear local auth state (logout from MongoDB JWT session).
     */
    logout: () => clearAuth(),
};


// ─── Typed Helpers (per resource) ────────────────────────────────────────────


// USERS
export const usersApi = {
    register: (body) => apiCall("POST", "/users", body),
    login: (body) => apiCall("POST", "/users/login", body),
    getAll: () => apiCall("GET", "/users"),
    getById: (id) => apiCall("GET", `/users/${id}`),
    update: (id, body) => apiCall("PUT", `/users/${id}`, body),
    remove: (id) => apiCall("DELETE", `/users/${id}`),
};

// CUSTOMERS
export const customersApi = {
    create: (body) => apiCall("POST", "/customers", body),
    getAll: () => apiCall("GET", "/customers"),
    getById: (id) => apiCall("GET", `/customers/${id}`),
    getByUser: (userId) => apiCall("GET", `/customers/user/${userId}`),
    update: (id, body) => apiCall("PUT", `/customers/${id}`, body),
    remove: (id) => apiCall("DELETE", `/customers/${id}`),
};

// WORKERS
export const workersApi = {
    create: (body) => apiCall("POST", "/workers", body),
    getAll: () => apiCall("GET", "/workers"),
    getNearby: (lat, lng) => apiCall("GET", `/workers/nearby?lat=${lat}&lng=${lng}`),
    getNearbySkill: (lat, lng, skill) => apiCall("GET", `/workers/nearby?lat=${lat}&lng=${lng}&skill=${skill}`),
    getById: (id) => apiCall("GET", `/workers/${id}`),
    getByUser: (userId) => apiCall("GET", `/workers/user/${userId}`),
    update: (id, body) => apiCall("PUT", `/workers/${id}`, body),
    updateAvailability: (id, status) => apiCall("PUT", `/workers/${id}/availability`, { availability_status: status }),
    addDocument: (id, body) => apiCall("POST", `/workers/${id}/documents`, body),
    remove: (id) => apiCall("DELETE", `/workers/${id}`),
};

// PROFESSIONS
export const professionsApi = {
    create: (body) => apiCall("POST", "/professions", body),
    getAll: () => apiCall("GET", "/professions"),
    getById: (id) => apiCall("GET", `/professions/${id}`),
    update: (id, body) => apiCall("PUT", `/professions/${id}`, body),
    remove: (id) => apiCall("DELETE", `/professions/${id}`),
};

// JOBS
export const jobsApi = {
    getMyJobs: () => apiCall("GET", "/jobs/my", null, getToken()),
    create: (body) => apiCall("POST", "/jobs", body, getToken()),
    getAll: () => apiCall("GET", "/jobs"),
    getById: (id) => apiCall("GET", `/jobs/${id}`),
    getByCustomer: (customerId) => apiCall("GET", `/jobs/customer/${customerId}`),
    getByWorker: (workerId) => apiCall("GET", `/jobs/worker/${workerId}`),
    updateStatus: (id, status) => apiCall("PUT", `/jobs/${id}/status`, { job_status: status }),
    assign: (id, wId) => apiCall("PUT", `/jobs/${id}/assign`, { worker_id: wId }),
    generateOTP: (id) => apiCall("POST", `/jobs/${id}/otp/generate`),
    verifyOTP: (id, code) => apiCall("PUT", `/jobs/${id}/otp/verify`, { otp_code: code }),
    startJob: (id) => apiCall("PUT", `/jobs/${id}/start`),
    remove: (id) => apiCall("DELETE", `/jobs/${id}`),
};

// PAYMENTS
export const paymentsApi = {
    create: (body) => apiCall("POST", "/payments", body),
    getAll: () => apiCall("GET", "/payments"),
    getById: (id) => apiCall("GET", `/payments/${id}`),
    getByJob: (jobId) => apiCall("GET", `/payments/job/${jobId}`),
    updateStatus: (id, body) => apiCall("PUT", `/payments/${id}/status`, body),
    remove: (id) => apiCall("DELETE", `/payments/${id}`),
};

// RATINGS
export const ratingsApi = {
    submit: (body) => apiCall("POST", "/ratings", body),
    getByWorker: (wId) => apiCall("GET", `/ratings/worker/${wId}`),
    getByJob: (jobId) => apiCall("GET", `/ratings/job/${jobId}`),
    remove: (id) => apiCall("DELETE", `/ratings/${id}`),
};

// NOTIFICATIONS
export const notificationsApi = {
    create: (body) => apiCall("POST", "/notifications", body),
    getByUser: (userId) => apiCall("GET", `/notifications/user/${userId}`),
    getUnread: (userId) => apiCall("GET", `/notifications/user/${userId}/unread`),
    markRead: (id) => apiCall("PUT", `/notifications/${id}/read`),
    markAllRead: (userId) => apiCall("PUT", `/notifications/user/${userId}/read-all`),
    remove: (id) => apiCall("DELETE", `/notifications/${id}`),
};

// EMERGENCIES
export const emergenciesApi = {
    create: (body) => apiCall("POST", "/emergencies", body),
    getAll: () => apiCall("GET", "/emergencies"),
    getById: (id) => apiCall("GET", `/emergencies/${id}`),
    updateStatus: (id, st) => apiCall("PUT", `/emergencies/${id}/status`, { status: st }),
};

// ADMINS
export const adminsApi = {
    create: (body) => apiCall("POST", "/admins", body),
    getAll: () => apiCall("GET", "/admins"),
    getById: (id) => apiCall("GET", `/admins/${id}`),
    remove: (id) => apiCall("DELETE", `/admins/${id}`),
};

// WORKER DASHBOARD
export const workerDashboardApi = {
    getDashboard: (workerId) => apiCall("GET", `/workers/${workerId}/dashboard`),
    getLeaderboard: () => apiCall("GET", "/workers/leaderboard"),
    getAvailableJobs: (professionId) => apiCall("GET", `/jobs/available/${professionId}`),
    acceptJob: (jobId, workerId) => apiCall("PUT", `/jobs/${jobId}/accept`, { worker_id: workerId }),
    completeJob: (jobId) => apiCall("PUT", `/jobs/${jobId}/complete`),
    maskedCall: (workerId, jobId) => apiCall("POST", "/masked-call", { worker_id: workerId, job_id: jobId }),
};

// QUOTES
export const quotesApi = {
    create: (body) => apiCall("POST", "/quotes", body, getToken()),
    getMyQuotes: () => apiCall("GET", "/quotes/my", null, getToken()),
    getByJob: (jobId) => apiCall("GET", `/quotes/job/${jobId}`),
    accept: (id) => apiCall("PUT", `/quotes/${id}/accept`),
    counter: (id, amount, note) => apiCall("PUT", `/quotes/${id}/counter`, { amount, note }),
    acceptByWorker: (id) => apiCall("PUT", `/quotes/${id}/accept-by-worker`),
    reject: (id) => apiCall("PUT", `/quotes/${id}/reject`),
};
