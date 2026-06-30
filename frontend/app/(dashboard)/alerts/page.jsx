"use client";
import { useState, useEffect } from "react";
import { alertsAPI, mlAPI } from "../../../lib/api";
import { Bell, BellOff, Trash2, Plus } from "lucide-react";

const ALERT_TYPES = [
  { value: "price_above",  label: "Price Above ₹",  needsThreshold: true  },
  { value: "price_below",  label: "Price Below ₹",  needsThreshold: true  },
  { value: "signal_buy",   label: "BUY Signal",     needsThreshold: false },
  { value: "signal_sell",  label: "SELL Signal",    needsThreshold: false },
];

export default function AlertsPage() {
  const [alerts,  setAlerts]  = useState([]);
  const [stocks,  setStocks]  = useState([]);
  const [loading, setLoad]    = useState(true);
  const [form,    setForm]    = useState({ symbol: "TCS.NS", type: "signal_buy", threshold: "" });
  const [saving,  setSaving]  = useState(false);
  const [err,     setErr]     = useState("");

  useEffect(() => {
    Promise.all([
      alertsAPI.get().then(({ data }) => setAlerts(data)),
      mlAPI.stocks().then(({ data }) => setStocks(data.stocks || [])),
    ]).finally(() => setLoad(false));
  }, []);

  const create = async (e) => {
    e.preventDefault(); setErr(""); setSaving(true);
    try {
      const s = stocks.find(s => s.symbol === form.symbol);
      const payload = { ...form, name: s?.name || form.symbol };
      if (ALERT_TYPES.find(t => t.value === form.type)?.needsThreshold && !form.threshold)
        throw new Error("Threshold required for price alerts");
      const { data } = await alertsAPI.create(payload);
      setAlerts(prev => [data, ...prev]);
      setForm({ symbol: "TCS.NS", type: "signal_buy", threshold: "" });
    } catch (e) { setErr(e.response?.data?.message || e.message); }
    finally { setSaving(false); }
  };

  const remove = async (id) => {
    await alertsAPI.delete(id);
    setAlerts(prev => prev.filter(a => a._id !== id));
  };

  const selectedType = ALERT_TYPES.find(t => t.value === form.type);

  return (
    <div className="fade">
      <div className="ph">
        <h1 className="ph-title">ALERTS</h1>
        <p className="ph-sub">Set price targets and signal notifications for your stocks</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "360px 1fr", gap: 20 }}>
        {/* Create alert */}
        <div>
          <div className="card-label" style={{ marginBottom: 12 }}>Create Alert</div>
          <div className="card">
            <form onSubmit={create} style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              <div>
                <div className="card-label" style={{ marginBottom: 6 }}>Stock</div>
                <select className="inp" value={form.symbol} onChange={e => setForm({ ...form, symbol: e.target.value })}>
                  {stocks.map(s => <option key={s.symbol} value={s.symbol}>{s.symbol.replace(".NS", "")} — {s.name}</option>)}
                </select>
              </div>
              <div>
                <div className="card-label" style={{ marginBottom: 6 }}>Alert Type</div>
                <select className="inp" value={form.type} onChange={e => setForm({ ...form, type: e.target.value, threshold: "" })}>
                  {ALERT_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                </select>
              </div>
              {selectedType?.needsThreshold && (
                <div>
                  <div className="card-label" style={{ marginBottom: 6 }}>Price Threshold (₹)</div>
                  <input type="number" className="inp" placeholder="e.g. 3500" value={form.threshold} onChange={e => setForm({ ...form, threshold: e.target.value })} min={1} />
                </div>
              )}
              {err && (
                <div style={{ background: "var(--sell-dim)", border: "1px solid rgba(255,45,85,0.25)", borderRadius: "var(--r)", padding: "9px 12px", fontSize: 12, color: "var(--sell)" }}>{err}</div>
              )}
              <button type="submit" disabled={saving} className="btn btn-accent" style={{ justifyContent: "center" }}>
                <Plus size={14} /> {saving ? "Creating…" : "Create Alert"}
              </button>
            </form>
          </div>

          {/* Info box */}
          <div style={{ marginTop: 16, padding: "14px 16px", background: "var(--accent-dim)", border: "1px solid rgba(0,212,255,0.15)", borderRadius: "var(--r2)" }}>
            <div style={{ fontFamily: "var(--f-mono)", fontSize: 10, color: "var(--accent)", letterSpacing: 1, textTransform: "uppercase", marginBottom: 8 }}>How Alerts Work</div>
            <p style={{ fontSize: 12, color: "var(--text2)", lineHeight: 1.6 }}>
              Price alerts trigger when the stock crosses your threshold. Signal alerts fire when the ML composite engine generates a BUY or SELL signal for that stock.
            </p>
          </div>
        </div>

        {/* Alert list */}
        <div>
          <div className="card-label" style={{ marginBottom: 12 }}>Active Alerts ({alerts.filter(a => a.active).length})</div>
          {loading ? (
            <div className="loader-c"><div className="spinner" /></div>
          ) : alerts.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "48px 20px" }}>
              <Bell size={32} color="var(--text3)" style={{ margin: "0 auto 12px" }} />
              <p style={{ color: "var(--text3)", fontSize: 13 }}>No alerts configured</p>
              <p style={{ color: "var(--text3)", fontSize: 12, marginTop: 6 }}>Create an alert from the form on the left</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {alerts.map(a => {
                const typeInfo = ALERT_TYPES.find(t => t.value === a.type);
                const isSignal = a.type.startsWith("signal_");
                const isBuy    = a.type === "signal_buy";
                return (
                  <div key={a._id} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px", opacity: a.triggered ? 0.5 : 1 }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
                      <div style={{ width: 36, height: 36, borderRadius: "50%", display: "flex", alignItems: "center", justifyContent: "center", background: a.active ? "var(--accent-dim)" : "var(--card2)", border: `1px solid ${a.active ? "rgba(0,212,255,0.2)" : "var(--border)"}` }}>
                        {a.active ? <Bell size={15} color="var(--accent)" /> : <BellOff size={15} color="var(--text3)" />}
                      </div>
                      <div>
                        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                          <span style={{ fontFamily: "var(--f-mono)", fontSize: 14, fontWeight: 600 }}>{a.symbol.replace(".NS", "")}</span>
                          {isSignal ? (
                            <span className={`sig ${isBuy ? "buy" : "sell"}`} style={{ fontSize: 10 }}>{isBuy ? "BUY SIGNAL" : "SELL SIGNAL"}</span>
                          ) : (
                            <span style={{ fontFamily: "var(--f-mono)", fontSize: 11, color: "var(--text2)" }}>
                              {a.type === "price_above" ? "↑" : "↓"} ₹{a.threshold?.toLocaleString("en-IN")}
                            </span>
                          )}
                          {a.triggered && <span style={{ fontFamily: "var(--f-mono)", fontSize: 9, color: "var(--hold)", background: "var(--hold-dim)", padding: "2px 6px", borderRadius: 4 }}>TRIGGERED</span>}
                        </div>
                        <div style={{ fontSize: 11, color: "var(--text3)", marginTop: 2 }}>{a.name} · {typeInfo?.label}</div>
                      </div>
                    </div>
                    <button onClick={() => remove(a._id)} className="btn btn-ghost" style={{ padding: "5px 10px" }}>
                      <Trash2 size={13} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
