"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { mlAPI, watchlistAPI } from "../../../lib/api";
import { Activity, TrendingUp, Zap, ArrowRight } from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const [stocks,    setStocks]    = useState([]);
  const [watchlist, setWatchlist] = useState([]);
  const [loading,   setLoading]   = useState(true);

  const user = typeof window !== "undefined"
    ? JSON.parse(localStorage.getItem("tma_user") || "{}") : {};

  useEffect(() => {
    Promise.all([
      mlAPI.stocks().then(({ data }) => setStocks(data.stocks || [])),
      watchlistAPI.get().then(({ data }) => setWatchlist(data)).catch(() => {}),
    ]).finally(() => setLoading(false));
  }, []);

  const isOpen = () => {
    const d = new Date(), h = d.getHours(), m = d.getMinutes(), day = d.getDay();
    return [1,2,3,4,5].includes(day) && (h*60+m) >= 555 && (h*60+m) <= 930;
  };

  const h = new Date().getHours();
  const greet = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="fade">
      {/* Header */}
      <div className="ph">
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <div>
            <div style={{ fontFamily:"var(--f-mono)", fontSize:11, color:"var(--text3)", textTransform:"uppercase", letterSpacing:2, marginBottom:6 }}>
              {greet}
            </div>
            <h1 className="ph-title">{user.name || "TRADER"}</h1>
            <p className="ph-sub">ML signal dashboard · NSE India · RF + LSTM + FinBERT</p>
          </div>
          <div style={{ display:"flex", alignItems:"center", gap:8, padding:"8px 16px", borderRadius:20, background: isOpen() ? "var(--buy-dim)" : "var(--card2)", border:`1px solid ${isOpen() ? "rgba(0,255,136,0.25)" : "var(--border2)"}` }}>
            <div style={{ width:6, height:6, borderRadius:"50%", background: isOpen() ? "var(--buy)" : "var(--text3)", animation: isOpen() ? "pulse 1.5s infinite" : "none" }} />
            <span style={{ fontFamily:"var(--f-mono)", fontSize:11, color: isOpen() ? "var(--buy)" : "var(--text3)", letterSpacing:1 }}>
              {isOpen() ? "NSE LIVE" : "MARKET CLOSED"}
            </span>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="stats" style={{ marginBottom:28 }}>
        <div className="stat-box">
          <div className="card-label">Stocks Tracked</div>
          <div className="stat-v acc">{stocks.length}</div>
        </div>
        <div className="stat-box">
          <div className="card-label">Watchlist</div>
          <div className="stat-v">{watchlist.length}</div>
        </div>
        <div className="stat-box">
          <div className="card-label">ML Models Active</div>
          <div className="stat-v acc" style={{ fontSize:14, paddingTop:4 }}>RF · LSTM · FinBERT</div>
        </div>
        <div className="stat-box">
          <div className="card-label">Data Feed</div>
          <div className="stat-v" style={{ fontSize:14, paddingTop:4 }}>NSE · yfinance</div>
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:20 }}>
        {/* Stock list */}
        <div className="card">
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
            <span className="card-label">NSE Stocks</span>
            <button onClick={() => router.push("/scan")} className="btn btn-ghost" style={{ padding:"4px 10px", fontSize:12 }}>
              Scan all <ArrowRight size={11} />
            </button>
          </div>
          {loading ? <div className="loader-c"><div className="spinner" /></div> : (
            <div>
              {stocks.map(s => (
                <div key={s.symbol} onClick={() => router.push(`/stock?symbol=${s.symbol}`)}
                  style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"9px 6px", borderRadius:"var(--r)", cursor:"pointer", transition:"background 0.1s" }}
                  onMouseEnter={e=>e.currentTarget.style.background="var(--glass)"}
                  onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <div>
                    <div style={{ fontFamily:"var(--f-mono)", fontSize:13, fontWeight:500 }}>{s.symbol.replace(".NS","")}</div>
                    <div style={{ fontSize:11, color:"var(--text3)", marginTop:1 }}>{s.name}</div>
                  </div>
                  <span style={{ fontFamily:"var(--f-mono)", fontSize:10, color:"var(--text3)", background:"var(--card2)", padding:"2px 8px", borderRadius:4 }}>{s.sector}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Watchlist */}
        <div className="card">
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
            <span className="card-label">My Watchlist</span>
            <button onClick={() => router.push("/watchlist")} className="btn btn-ghost" style={{ padding:"4px 10px", fontSize:12 }}>
              Manage <ArrowRight size={11} />
            </button>
          </div>
          {watchlist.length === 0 ? (
            <div style={{ textAlign:"center", padding:"40px 20px" }}>
              <Activity size={28} color="var(--text3)" style={{ margin:"0 auto 12px" }} />
              <p style={{ color:"var(--text3)", fontSize:13 }}>No stocks tracked yet</p>
              <button onClick={() => router.push("/scan")} className="btn btn-ghost" style={{ marginTop:12, fontSize:12 }}>
                Browse stocks
              </button>
            </div>
          ) : (
            watchlist.map(w => (
              <div key={w.symbol} onClick={() => router.push(`/stock?symbol=${w.symbol}`)}
                style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"9px 6px", borderRadius:"var(--r)", cursor:"pointer", transition:"background 0.1s" }}
                onMouseEnter={e=>e.currentTarget.style.background="var(--glass)"}
                onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                <div>
                  <div style={{ fontFamily:"var(--f-mono)", fontSize:13, fontWeight:500 }}>{w.symbol.replace(".NS","")}</div>
                  <div style={{ fontSize:11, color:"var(--text3)" }}>{w.name}</div>
                </div>
                <TrendingUp size={13} color="var(--accent)" />
              </div>
            ))
          )}
        </div>
      </div>

      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
    </div>
  );
}
