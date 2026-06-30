"use client";
import { useState, useEffect } from "react";
import { mlAPI } from "../../../lib/api";
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { FlaskConical, TrendingUp, TrendingDown } from "lucide-react";

export default function BacktestPage() {
  const [symbol,  setSymbol]  = useState("TCS.NS");
  const [period,  setPeriod]  = useState("1y");
  const [capital, setCapital] = useState(100000);
  const [result,  setResult]  = useState(null);
  const [stocks,  setStocks]  = useState([]);
  const [loading, setLoad]    = useState(false);
  const [err,     setErr]     = useState("");

  useEffect(()=>{ mlAPI.stocks().then(({data})=>setStocks(data.stocks||[])); },[]);

  const run = async () => {
    setLoad(true); setErr(""); setResult(null);
    try { const {data}=await mlAPI.backtest(symbol,period,capital); setResult(data); }
    catch(e){ setErr(e.response?.data?.message||"Backtest failed"); } finally { setLoad(false); }
  };

  const r = result;
  const positive = r && r.total_return_pct >= 0;

  // Decimate equity curve for chart performance
  const chartData = r ? r.equity_curve.filter((_,i)=>i%Math.max(1,Math.floor(r.equity_curve.length/150))===0) : [];
  const step = Math.max(1,Math.floor(chartData.length/8));
  const labeled = chartData.map((c,i)=>({...c,label:i%step===0?c.date?.slice(5):""}));

  return (
    <div className="fade">
      <div className="ph">
        <h1 className="ph-title">BACKTEST</h1>
        <p className="ph-sub">Simulate ML strategy on historical NSE data · Rule-based RF signals</p>
      </div>

      {/* Config */}
      <div className="card" style={{ marginBottom:24 }}>
        <div className="card-label" style={{ marginBottom:14 }}>Strategy Configuration</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr 1fr auto", gap:12, alignItems:"end" }}>
          <div>
            <div className="card-label" style={{ marginBottom:6 }}>Stock</div>
            <select value={symbol} onChange={e=>setSymbol(e.target.value)} className="inp">
              {stocks.map(s=><option key={s.symbol} value={s.symbol}>{s.symbol.replace(".NS","")} — {s.name}</option>)}
            </select>
          </div>
          <div>
            <div className="card-label" style={{ marginBottom:6 }}>Period</div>
            <select value={period} onChange={e=>setPeriod(e.target.value)} className="inp">
              {["6mo","1y","2y","3y","5y"].map(p=><option key={p} value={p}>{p}</option>)}
            </select>
          </div>
          <div>
            <div className="card-label" style={{ marginBottom:6 }}>Capital (₹)</div>
            <input type="number" value={capital} onChange={e=>setCapital(Number(e.target.value))} className="inp" min={10000} step={10000} />
          </div>
          <button onClick={run} disabled={loading} className="btn btn-accent" style={{ padding:"9px 24px" }}>
            <FlaskConical size={14} /> {loading?"Running…":"Run"}
          </button>
        </div>
        {err && <div style={{ marginTop:14, background:"var(--sell-dim)", border:"1px solid rgba(255,45,85,0.25)", borderRadius:"var(--r)", padding:"10px 14px", fontSize:13, color:"var(--sell)" }}>{err}</div>}
      </div>

      {loading && <div className="loader-c"><div className="spinner" /><span>Simulating strategy on {period} of data…</span></div>}

      {r && (
        <div className="fade">
          {/* KPIs */}
          <div className="stats" style={{ marginBottom:24 }}>
            <div className="stat-box">
              <div className="card-label">Total Return</div>
              <div className={`stat-v ${r.total_return_pct>=0?"buy":"sell"}`}>{r.total_return_pct>=0?"+":""}{r.total_return_pct}%</div>
            </div>
            <div className="stat-box">
              <div className="card-label">Buy & Hold Return</div>
              <div className={`stat-v ${r.bh_return_pct>=0?"buy":"sell"}`}>{r.bh_return_pct>=0?"+":""}{r.bh_return_pct}%</div>
            </div>
            <div className="stat-box">
              <div className="card-label">Alpha vs B&H</div>
              <div className={`stat-v ${r.alpha>=0?"buy":"sell"}`}>{r.alpha>=0?"+":""}{r.alpha}%</div>
            </div>
            <div className="stat-box">
              <div className="card-label">Final Equity</div>
              <div className="stat-v acc" style={{ fontSize:16 }}>₹{r.final_equity.toLocaleString("en-IN")}</div>
            </div>
            <div className="stat-box">
              <div className="card-label">Win Rate</div>
              <div className={`stat-v ${r.win_rate_pct>=50?"buy":"sell"}`}>{r.win_rate_pct}%</div>
            </div>
            <div className="stat-box">
              <div className="card-label">Sharpe Ratio</div>
              <div className={`stat-v ${r.sharpe_ratio>=1?"buy":r.sharpe_ratio>=0?"acc":"sell"}`}>{r.sharpe_ratio}</div>
            </div>
            <div className="stat-box">
              <div className="card-label">Max Drawdown</div>
              <div className="stat-v sell">{r.max_drawdown_pct}%</div>
            </div>
            <div className="stat-box">
              <div className="card-label">Total Trades</div>
              <div className="stat-v">{r.total_trades}</div>
            </div>
          </div>

          {/* Equity curve */}
          <div className="card" style={{ marginBottom:20 }}>
            <div className="card-label" style={{ marginBottom:16 }}>Equity Curve vs Price</div>
            <ResponsiveContainer width="100%" height={260}>
              <AreaChart data={labeled} margin={{top:4,right:8,bottom:4,left:0}}>
                <defs>
                  <linearGradient id="eq" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor={positive?"var(--buy)":"var(--sell)"} stopOpacity={0.25}/>
                    <stop offset="95%" stopColor={positive?"var(--buy)":"var(--sell)"} stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{fill:"var(--text3)",fontSize:10,fontFamily:"JetBrains Mono"}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill:"var(--text3)",fontSize:10,fontFamily:"JetBrains Mono"}} tickFormatter={v=>`₹${(v/1000).toFixed(0)}K`} width={58} domain={["auto","auto"]} />
                <Tooltip contentStyle={{background:"var(--card2)",border:"1px solid var(--border2)",borderRadius:8,fontFamily:"JetBrains Mono",fontSize:11}} formatter={(v,n)=>[`₹${v.toLocaleString("en-IN")}`,n]} />
                <ReferenceLine y={r.initial_capital} stroke="var(--border2)" strokeDasharray="4 4" />
                <Area type="monotone" dataKey="equity" stroke={positive?"var(--buy)":"var(--sell)"} fill="url(#eq)" strokeWidth={2} dot={false} name="Strategy Equity" />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Trade log */}
          {r.trades?.length > 0 && (
            <div className="card" style={{ padding:0, overflow:"hidden" }}>
              <div style={{ padding:"16px 20px", borderBottom:"1px solid var(--border)" }}>
                <span className="card-label">Recent Trades</span>
              </div>
              <table className="tbl">
                <thead><tr><th>Date</th><th>Action</th><th>Price (₹)</th><th>Qty</th><th>Value (₹)</th><th>P&L (₹)</th></tr></thead>
                <tbody>
                  {r.trades.map((t,i)=>(
                    <tr key={i}>
                      <td className="mono" style={{ fontSize:12 }}>{t.date}</td>
                      <td>
                        <span className={`sig ${t.action.includes("BUY")?"buy":"sell"}`} style={{ fontSize:10 }}>
                          {t.action.includes("BUY")?<TrendingUp size={10}/>:<TrendingDown size={10}/>}
                          {" "}{t.action}
                        </span>
                      </td>
                      <td className="mono">₹{t.price?.toLocaleString("en-IN")}</td>
                      <td className="mono">{t.qty}</td>
                      <td className="mono">₹{t.value?.toLocaleString("en-IN")}</td>
                      <td className="mono" style={{ color: t.pnl==null?"var(--text3)":t.pnl>=0?"var(--buy)":"var(--sell)" }}>
                        {t.pnl != null ? `${t.pnl>=0?"+":""}₹${t.pnl?.toLocaleString("en-IN")}` : "—"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
