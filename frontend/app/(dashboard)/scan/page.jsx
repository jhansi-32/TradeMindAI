"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { mlAPI } from "../../../lib/api";
import { RefreshCw } from "lucide-react";

export default function ScanPage() {
  const router = useRouter();
  const [scan,    setScan]    = useState([]);
  const [loading, setLoad]    = useState(false);
  const [filter,  setFilter]  = useState("ALL");
  const [last,    setLast]    = useState(null);

  const run = async () => {
    setLoad(true);
    try { const {data}=await mlAPI.scan(); setScan(data.scan||[]); setLast(new Date().toLocaleTimeString()); }
    catch(e){ console.error(e); } finally { setLoad(false); }
  };

  useEffect(()=>{ run(); },[]);

  const shown = filter==="ALL" ? scan : scan.filter(s=>s.signal===filter);
  const buys  = scan.filter(s=>s.signal==="BUY").length;
  const holds = scan.filter(s=>s.signal==="HOLD").length;
  const sells = scan.filter(s=>s.signal==="SELL").length;

  return (
    <div className="fade">
      <div className="ph">
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
          <div>
            <h1 className="ph-title">MARKET SCAN</h1>
            <p className="ph-sub">ML signal scan · {scan.length} NSE stocks · Random Forest + LSTM composite</p>
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            {last && <span style={{ fontFamily:"var(--f-mono)", fontSize:10, color:"var(--text3)" }}>Updated {last}</span>}
            <button onClick={run} disabled={loading} className="btn btn-accent">
              <RefreshCw size={13} style={{ animation:loading?"spin 0.7s linear infinite":"none" }} />
              {loading ? "Scanning…" : "Run Scan"}
            </button>
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="stats" style={{ marginBottom:24 }}>
        <div className="stat-box" style={{ cursor:"pointer" }} onClick={()=>setFilter("BUY")}>
          <div className="card-label">BUY Signals</div>
          <div className="stat-v buy">{buys}</div>
        </div>
        <div className="stat-box" style={{ cursor:"pointer" }} onClick={()=>setFilter("HOLD")}>
          <div className="card-label">HOLD Signals</div>
          <div className="stat-v" style={{ color:"var(--hold)" }}>{holds}</div>
        </div>
        <div className="stat-box" style={{ cursor:"pointer" }} onClick={()=>setFilter("SELL")}>
          <div className="card-label">SELL Signals</div>
          <div className="stat-v sell">{sells}</div>
        </div>
        <div className="stat-box">
          <div className="card-label">Market Mood</div>
          <div className="stat-v" style={{ fontSize:15, paddingTop:4, color: buys>sells?"var(--buy)":sells>buys?"var(--sell)":"var(--hold)" }}>
            {buys>sells?"BULLISH":sells>buys?"BEARISH":"NEUTRAL"}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div style={{ display:"flex", gap:6, marginBottom:16 }}>
        {["ALL","BUY","HOLD","SELL"].map(f=>(
          <button key={f} onClick={()=>setFilter(f)} style={{ padding:"5px 16px", borderRadius:"var(--r)", border:"1px solid var(--border2)", background:filter===f?"var(--card2)":"transparent", color:filter===f?"var(--text)":"var(--text3)", fontFamily:"var(--f-mono)", fontSize:11, cursor:"pointer", letterSpacing:1 }}>
            {f}
          </button>
        ))}
      </div>

      {/* Table */}
      <div className="card" style={{ padding:0, overflow:"hidden" }}>
        {loading ? (
          <div className="loader-c" style={{ padding:60 }}>
            <div className="spinner" />
            <span>Running ML models across {scan.length||12} stocks…</span>
          </div>
        ) : (
          <table className="tbl">
            <thead>
              <tr>
                <th>Symbol</th><th>Company</th><th>Sector</th>
                <th>Price (₹)</th><th>Signal</th>
                <th style={{ minWidth:120 }}>Score</th><th>RSI</th>
              </tr>
            </thead>
            <tbody>
              {shown.map(s=>(
                <tr key={s.symbol} onClick={()=>router.push(`/stock?symbol=${s.symbol}`)} style={{ cursor:"pointer" }}>
                  <td className="mono" style={{ fontWeight:600 }}>{s.symbol.replace(".NS","")}</td>
                  <td style={{ color:"var(--text2)", fontSize:13 }}>{s.name}</td>
                  <td>
                    <span style={{ fontFamily:"var(--f-mono)", fontSize:10, padding:"2px 8px", background:"var(--card2)", borderRadius:4, color:"var(--text3)", letterSpacing:0.5 }}>{s.sector}</span>
                  </td>
                  <td className="mono">₹{s.price?.toLocaleString("en-IN")}</td>
                  <td><span className={`sig ${s.signal?.toLowerCase()}`}>{s.signal}</span></td>
                  <td>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <div className="score-bar" style={{ flex:1, minWidth:60 }}>
                        <div className="score-fill" style={{ width:`${s.score}%` }} />
                      </div>
                      <span style={{ fontFamily:"var(--f-mono)", fontSize:11, color:s.color, minWidth:28 }}>{s.score}</span>
                    </div>
                  </td>
                  <td className="mono" style={{ color:s.rsi<30?"var(--buy)":s.rsi>70?"var(--sell)":"var(--text2)" }}>{s.rsi}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
