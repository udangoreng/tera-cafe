import axios from "axios";

/* ============================================================
   KLIEN API TERPUSAT (FS-5)
   Semua halaman memanggil back-end Express lewat file ini.
   Base URL dari REACT_APP_API_URL (lihat .env.example), default
   http://localhost:5000/api/v1 untuk pengembangan lokal.
   ============================================================ */
export const API_BASE_URL = (
  process.env.REACT_APP_API_URL || "http://localhost:5000/api/v1"
).replace(/\/$/, "");

const TOKEN_KEY = "tera_admin";
const USER_KEY = "tera_user";

export const auth = {
  getToken() {
    try { return localStorage.getItem(TOKEN_KEY); } catch { return null; }
  },
  getUser() {
    try { return JSON.parse(localStorage.getItem(USER_KEY) || "null"); } catch { return null; }
  },
  save(token, user) {
    try {
      localStorage.setItem(TOKEN_KEY, token);
      localStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch { /* penyimpanan diblokir: sesi hanya berlaku selama halaman terbuka */ }
  },
  clear() {
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch { /* abaikan */ }
  },
  logout() {
    auth.clear();
    window.location.href = "/login";
  },
};

const http = axios.create({ baseURL: API_BASE_URL, timeout: 15000 });

http.interceptors.request.use((config) => {
  const token = auth.getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

/* Respons sukses selalu { success, data } -> kembalikan data saja.
   Error dinormalkan menjadi Error biasa dengan pesan yang ramah pengguna. */
http.interceptors.response.use(
  (res) => (res.data && res.data.success !== undefined && !(res.data instanceof Blob) ? res.data.data : res.data),
  (err) => {
    const body = err.response && err.response.data;
    const status = err.response ? err.response.status : 0;

    // Sesi staf habis / token tidak valid pada endpoint terproteksi -> kembali ke login
    if (status === 401 && auth.getToken() && body && body.code === "UNAUTHENTICATED") {
      auth.clear();
      if (window.location.pathname !== "/login") window.location.href = "/login";
    }

    let message = "Server belum bisa dihubungi. Coba lagi sebentar.";
    if (body && body.message) message = body.message;
    else if (err.code === "ECONNABORTED") message = "Permintaan terlalu lama. Coba lagi sebentar.";
    else if (status >= 500) message = "Terjadi kesalahan di server. Coba lagi nanti.";

    const e = new Error(message);
    e.status = status;
    e.code = body && body.code;
    e.details = body && body.details;
    return Promise.reject(e);
  }
);

/* ----- publik ----- */
export const getTables = () => http.get("/tables");
export const getTable = (id) => http.get(`/tables/${id}`);
export const requestTable = (id, tipe) => http.post(`/tables/${id}/requests`, { tipe });
export const getTariffs = () => http.get("/tariffs");
export const getMenu = () => http.get("/menu");
export const createBooking = (body) => http.post("/bookings", body);
export const getBooking = (code) => http.get(`/bookings/${encodeURIComponent(code)}`);
export const cancelBooking = (code) => http.delete(`/bookings/${encodeURIComponent(code)}`);
export const joinQueue = (body) => http.post("/queue", body);
export const getQueueSummary = () => http.get("/queue");
export const getQueueEntry = (code) => http.get(`/queue/${encodeURIComponent(code)}`);
export const leaveQueue = (code) => http.delete(`/queue/${encodeURIComponent(code)}`);
export const postChat = (body) => http.post("/chat", body);
export const sendFeedback = (body) => http.post("/feedback", body);
export const postScore = (body) => http.post("/scores", body);
export const getWeeklyScores = () => http.get("/scores/weekly");

/* ----- auth, staf, owner ----- */
export const login = (username, password) => http.post("/auth/login", { username, password });
export const getMe = () => http.get("/auth/me");
export const getStaffOverview = () => http.get("/staff/overview");
export const setTableStatus = (id, status, estimasiMenit) =>
  http.patch(`/staff/tables/${id}`, estimasiMenit ? { status, estimasiMenit } : { status });
export const seatQueue = (id) => http.post(`/staff/queue/${id}/seat`);
export const skipQueue = (id) => http.post(`/staff/queue/${id}/skip`);
export const handleRequest = (id) => http.post(`/staff/requests/${id}/handle`);
export const completeBooking = (id) => http.post(`/staff/bookings/${id}/complete`);
export const getStaffFeedback = () => http.get("/staff/feedback");
export const getAdminBookings = (params) => http.get("/staff/bookings", { params });
export const createAdminBooking = (body) => http.post("/staff/bookings", body);
export const rescheduleAdminBooking = (code, body) => http.patch(`/staff/bookings/${encodeURIComponent(code)}`, body);
export const cancelAdminBooking = (code) => http.delete(`/staff/bookings/${encodeURIComponent(code)}`);

export const getAnalytics = (params) => http.get("/owner/analytics", { params });
export const getWeeklySummary = (minggu) => http.get("/owner/weekly-summary", { params: minggu ? { minggu } : {} });
export const getDsSummary = (params) => http.get("/owner/ds-summary", { params, paramsSerializer: { indexes: null } });
export const getForecast = () => http.get("/owner/forecast");
export const createMenuItem = (body) => http.post("/owner/menu", body);
export const updateMenuItem = (id, body) => http.patch(`/owner/menu/${id}`, body);
export const deleteMenuItem = (id) => http.delete(`/owner/menu/${id}`);
export const createPromoDraft = () => http.post("/owner/promo-draft");

export default http;
