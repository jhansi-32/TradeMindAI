import axios from "axios";

const api = axios.create({ baseURL: typeof window !== "undefined" ? "/api" : "http://localhost:5000/api" });

api.interceptors.request.use((c) => {
  if (typeof window !== "undefined") {
    const t = localStorage.getItem("tma_token");
    if (t) c.headers.Authorization = `Bearer ${t}`;
  }
  return c;
});

export const authAPI = {
  register: (d) => api.post("/auth/register", d),
  login:    (d) => api.post("/auth/login", d),
  me:       ()  => api.get("/auth/me"),
};

export const mlAPI = {
  stocks:    ()              => api.get("/ml/stocks"),
  predict:   (sym, p)        => api.get("/ml/predict",   { params: { symbol: sym, period: p } }),
  history:   (sym, p)        => api.get("/ml/history",   { params: { symbol: sym, period: p } }),
  sentiment: (sym, name)     => api.get("/ml/sentiment", { params: { symbol: sym, name } }),
  backtest:  (sym, p, cap)   => api.get("/ml/backtest",  { params: { symbol: sym, period: p, capital: cap } }),
  scan:      ()              => api.get("/ml/scan"),
};

export const watchlistAPI = {
  get:    ()     => api.get("/watchlist"),
  add:    (d)    => api.post("/watchlist", d),
  remove: (sym)  => api.delete(`/watchlist/${sym}`),
};

export const alertsAPI = {
  get:    ()     => api.get("/alerts"),
  create: (d)    => api.post("/alerts", d),
  delete: (id)   => api.delete(`/alerts/${id}`),
};

export default api;
