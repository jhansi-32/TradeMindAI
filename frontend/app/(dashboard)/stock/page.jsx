"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { mlAPI, watchlistAPI } from "../../../lib/api";
import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from "recharts";
import { TrendingUp, TrendingDown, Minus, BookMarked, BookmarkX, RefreshCw } from "lucide-react";

const PERIODS = ["1mo","3mo","6mo","1y","2y"];
const SIG_ICON = { BUY: TrendingUp, SELL: TrendingDown, HOLD: Minus };
const SIG_CLS  = { BUY:"buy", SELL:"sell", HOLD:"hold" };

function StockContent() {
  const sp     = useSearchParams();
  const symbol = sp.get("symbol") || "TCS.NS";

  const [period,  setPeriod]  = useState("6mo");
  const [pred,    setPred]    = useState(null);
  const [hist,    setHist]    = useState(null);
  const [sent,    setSent]    = useState(null);
  const [stocks,  setStocks]  = useState([]);
  const [lp,setLp]=useState(false), [lh,setLh]=useState(false);
  const [wl,setWl]=useState([]);
  const [view,setView]=useState("price");

  useEffect(() => {
    mlAPI.stocks().then(({data})=>setStocks(data.stocks||[]));
    watchlistAPI.get().then(({data})=>setWl(data)).catch(()=>{});
  }, []);

  const load = () => {
    setLp(true); setLh(true); setSent(null);
    mlAPI.predict(symbol, period).then(({data})=>setPred(data)).catch(()=>setPred(null)).finally(()=>setLp(false));
    mlAPI.history(symbol, period).then(({data})=>setHist(data)).catch(()=>setHist(null)).finally(()=>setLh(false));
    const s = stocks.find(s=>s.symbol===symbol);
    mlAPI.sentiment(symbol, s?.name||"").then(({data})=>setSent(data)).catch(()=>{});
  };

  useEffect(()=>{ if(stocks.length>0||symbol) load(); }, [symbol, period]);
  useEffect(()=>{ if(stocks.length>0) load(); }, [stocks.length]);

  const inWl = wl.some(w=>w.symbol===symbol);
  const toggleWl = async () => {
    try {
      if (inWl) { await watchlistAPI.remove(symbol); setWl(p=>p.filter(w=>w.symbol!==symbol)); }
      else { const s=stocks.find(s=>s.symbol===symbol); const {data}=await watchlistAPI.add({symbol,name:s?.name||symbol,sector:s?.sector||""}); setWl(p=>[...p,data]); }
    } catch(e) { console.error(e); }
  };

  const candles = hist?.candles || [];
  const step = Math.max(1, Math.floor(candles.length/8));
  const chartData = candles.map((c,i)=>({...c,label:i%step===0?c.date?.slice(5):""}));

  const Icon = pred?.composite ? (SIG_ICON[pred.composite.signal]||Minus) : Minus;
  const T = pred?.technicals||{};
  const rsiColor = T.rsi < 30 ? "var(--buy)" : T.rsi > 70 ? "var(--sell)" : "var(--text)";

  return (
    <div className="fade">
      {/* Header */}
      <div className="ph">
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexWrap:"wrap", gap:12 }}>
          <div>
            <div style={{ display:"flex", alignItems:"center", gap:12 }}>
              <h1 className="ph-title">{symbol.replace(".NS","").replace(".BO","")}</h1>
              {pred?.composite && <span className={`sig ${SIG_CLS[pred.composite.signal]}`}>{pred.composite.signal}</span>}
            </div>
            <p className="ph-sub">{stocks.find(s=>s.symbol===symbol)?.name||symbol}</p>
            {pred?.current_price && (
              <div style={{ fontFamily:"var(--f-mono)", fontSize:26, fontWeight:600, marginTop:6 }}>
                ₹{pred.current_price.toLocaleString("en-IN")}
              </div>
            )}
          </div>
          <div style={{ display:"flex", gap:8, alignItems:"center", flexWrap:"wrap" }}>
            <select value={symbol} onChange={e=>window.location.href=`/stock?symbol=${e.target.value}`} className="inp" style={{ width:"auto" }}>
              {stocks.map(s=><option key={s.symbol} value={s.symbol}>{s.symbol.replace(".NS","")}</option>)}
            </select>
            <button onClick={load} className="btn btn-ghost"><RefreshCw size={13} /> Refresh</button>
            <button onClick={toggleWl} className={`btn ${inWl?"btn-sell":"btn-ghost"}`}>
              {inWl?<BookmarkX size={13}/>:<BookMarked size={13}/>} {inWl?"Unwatch":"Watch"}
            </button>
          </div>
        </div>
      </div>

      <div style={{ display:"grid", gridTemplateColumns:"1fr 290px", gap:20 }}>
        {/* Left */}
        <div style={{ display:"flex", flexDirection:"column", gap:20 }}>

          {/* Chart */}
          <div className="card">
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
              <div style={{ display:"flex", gap:4 }}>
                {["price","rsi","volume"].map(v=>(
                  <button key={v} onClick={()=>setView(v)} style={{ padding:"4px 12px", borderRadius:6, border:"1px solid var(--border2)", background:view===v?"var(--card2)":"transparent", color:view===v?"var(--text)":"var(--text3)", fontFamily:"var(--f-mono)", fontSize:10, cursor:"pointer", textTransform:"uppercase", letterSpacing:1 }}>{v}</button>
                ))}
              </div>
              <div style={{ display:"flex", gap:4 }}>
                {PERIODS.map(p=>(
                  <button key={p} onClick={()=>setPeriod(p)} style={{ padding:"4px 10px", borderRadius:6, border:"1px solid var(--border2)", background:period===p?"var(--card2)":"transparent", color:period===p?"var(--text)":"var(--text3)", fontFamily:"var(--f-mono)", fontSize:10, cursor:"pointer" }}>{p}</button>
                ))}
              </div>
            </div>
            {lh ? <div className="loader-c"><div className="spinner" /></div> : (
              <ResponsiveContainer width="100%" height={260}>
                {view==="price" ? (
                  <ComposedChart data={chartData} margin={{top:4,right:8,bottom:4,left:0}}>
                    <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{fill:"var(--text3)",fontSize:10,fontFamily:"JetBrains Mono"}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill:"var(--text3)",fontSize:10,fontFamily:"JetBrains Mono"}} tickFormatter={v=>`₹${v}`} width={72} domain={["auto","auto"]} />
                    <Tooltip contentStyle={{background:"var(--card2)",border:"1px solid var(--border2)",borderRadius:8,fontFamily:"JetBrains Mono",fontSize:11}} />
                    <Line type="monotone" dataKey="close"  stroke="var(--accent)" dot={false} strokeWidth={2} />
                    <Line type="monotone" dataKey="sma_20" stroke="rgba(255,171,0,0.7)" dot={false} strokeWidth={1} strokeDasharray="4 2" />
                    <Line type="monotone" dataKey="sma_50" stroke="rgba(255,45,85,0.6)" dot={false} strokeWidth={1} strokeDasharray="4 2" />
                    {chartData[0]?.bb_upper && <Line type="monotone" dataKey="bb_upper" stroke="rgba(124,58,237,0.4)" dot={false} strokeWidth={1} />}
                    {chartData[0]?.bb_lower && <Line type="monotone" dataKey="bb_lower" stroke="rgba(124,58,237,0.4)" dot={false} strokeWidth={1} />}
                  </ComposedChart>
                ) : view==="rsi" ? (
                  <ComposedChart data={chartData} margin={{top:4,right:8,bottom:4,left:0}}>
                    <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{fill:"var(--text3)",fontSize:10,fontFamily:"JetBrains Mono"}} />
                    <YAxis domain={[0,100]} axisLine={false} tickLine={false} tick={{fill:"var(--text3)",fontSize:10,fontFamily:"JetBrains Mono"}} width={32} />
                    <Tooltip contentStyle={{background:"var(--card2)",border:"1px solid var(--border2)",borderRadius:8,fontFamily:"JetBrains Mono",fontSize:11}} />
                    <ReferenceLine y={70} stroke="var(--sell)" strokeDasharray="4 4" opacity={0.5} />
                    <ReferenceLine y={30} stroke="var(--buy)"  strokeDasharray="4 4" opacity={0.5} />
                    <Line type="monotone" dataKey="rsi" stroke="var(--hold)" dot={false} strokeWidth={2} />
                  </ComposedChart>
                ) : (
                  <ComposedChart data={chartData} margin={{top:4,right:8,bottom:4,left:0}}>
                    <CartesianGrid strokeDasharray="2 4" stroke="var(--border)" vertical={false} />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{fill:"var(--text3)",fontSize:10,fontFamily:"JetBrains Mono"}} />
                    <YAxis axisLine={false} tickLine={false} tick={{fill:"var(--text3)",fontSize:10,fontFamily:"JetBrains Mono"}} tickFormatter={v=>`${(v/1e6).toFixed(0)}M`} width={52} />
                    <Tooltip contentStyle={{background:"var(--card2)",border:"1px solid var(--border2)",borderRadius:8,fontFamily:"JetBrains Mono",fontSize:11}} />
                    <Bar dataKey="volume" fill="rgba(0,212,255,0.35)" radius={[2,2,0,0]} />
                  </ComposedChart>
                )}
              </ResponsiveContainer>
            )}
          </div>

          {/* Sentiment */}
          {sent && (
            <div className="card">
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:14 }}>
                <span className="card-label">News Sentiment · FinBERT NLP</span>
                <span className={`sig ${SIG_CLS[sent.signal]||"hold"}`}>{sent.overall}</span>
              </div>
              <div style={{ display:"flex", gap:10, marginBottom:14 }}>
                {[["Bullish",sent.bullish_count,"var(--buy)"],["Neutral",sent.neutral_count,"var(--text2)"],["Bearish",sent.bearish_count,"var(--sell)"]].map(([l,c,col])=>(
                  <div key={l} style={{ flex:1, textAlign:"center", background:"var(--card2)", border:"1px solid var(--border)", borderRadius:"var(--r)", padding:"12px 8px" }}>
                    <div style={{ fontFamily:"var(--f-mono)", fontSize:22, fontWeight:600, color:col }}>{c}</div>
                    <div style={{ fontSize:10, color:"var(--text3)", textTransform:"uppercase", letterSpacing:1, marginTop:2 }}>{l}</div>
                  </div>
                ))}
              </div>
              <div style={{ display:"flex", flexDirection:"column", gap:6 }}>
                {sent.headlines?.slice(0,4).map((h,i)=>(
                  <div key={i} style={{ display:"flex", gap:8, alignItems:"flex-start", padding:"8px 10px", background:"var(--card2)", borderRadius:"var(--r)" }}>
                    <span className={`sig ${h.label==="positive"?"buy":h.label==="negative"?"sell":"hold"}`} style={{ flexShrink:0, fontSize:9, padding:"2px 6px" }}>
                      {h.label?.slice(0,4).toUpperCase()}
                    </span>
                    <span style={{ fontSize:12, color:"var(--text2)", lineHeight:1.4 }}>{h.text}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right — Signal card */}
        <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
          {lp ? (
            <div className="card"><div className="loader-c"><div className="spinner" /></div></div>
          ) : pred ? (
            <div className="card">
              {/* Composite */}
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20 }}>
                <div>
                  <div className="card-label">COMPOSITE SIGNAL</div>
                  <div style={{ fontFamily:"var(--f-mono)", fontSize:32, fontWeight:700, color:pred.composite?.color, marginTop:4, letterSpacing:2 }}>
                    {pred.composite?.signal}
                  </div>
                  <div style={{ fontFamily:"var(--f-mono)", fontSize:11, color:"var(--text2)", marginTop:2 }}>
                    Score: <span style={{ color:pred.composite?.color }}>{pred.composite?.score}</span>/100
                  </div>
                </div>
                <div style={{ width:56, height:56, borderRadius:"50%", background:`color-mix(in srgb, ${pred.composite?.color} 12%, transparent)`, border:`2px solid ${pred.composite?.color}`, display:"flex", alignItems:"center", justifyContent:"center" }}>
                  <Icon size={24} color={pred.composite?.color} />
                </div>
              </div>

              {/* Score bar */}
              <div className="score-bar" style={{ marginBottom:20 }}>
                <div className="score-fill" style={{ width:`${pred.composite?.score}%` }} />
              </div>

              {/* Models */}
              <div className="card-label" style={{ marginBottom:10 }}>Model Breakdown</div>
              <div style={{ display:"flex", flexDirection:"column", gap:6, marginBottom:20 }}>
                {pred.signals?.random_forest && <ModelRow label="Random Forest" sig={pred.signals.random_forest.signal} detail={`${pred.signals.random_forest.confidence}% conf`} />}
                {pred.signals?.linear_regression && <ModelRow label="Linear Regression" sig={pred.signals.linear_regression.signal} detail={`Target ₹${pred.signals.linear_regression.price_target}`} />}
                {pred.signals?.lstm && <ModelRow label="LSTM Forecast" sig={pred.signals.lstm.signal} detail={`7d ${pred.signals.lstm.trend_pct>0?"+":""}${pred.signals.lstm.trend_pct}%`} />}
              </div>

              {/* Technicals */}
              <div className="card-label" style={{ marginBottom:10 }}>Technicals</div>
              {[
                ["RSI (14)", T.rsi, rsiColor],
                ["MACD", T.macd?.toFixed(3)],
                ["ADX", T.adx?.toFixed(1)],
                ["BB %", `${T.bb_pct?.toFixed(1)}%`],
                ["SMA 20", `₹${T.sma_20}`],
                ["SMA 50", `₹${T.sma_50}`],
                ["Vol Ratio", T.vol_ratio?.toFixed(2), T.vol_ratio>1.5?"var(--buy)":undefined],
                ["ATR", `₹${T.atr}`],
              ].map(([lbl,val,col])=>(
                <div key={lbl} style={{ display:"flex", justifyContent:"space-between", padding:"6px 0", borderBottom:"1px solid var(--border)" }}>
                  <span style={{ fontSize:11, color:"var(--text3)", fontFamily:"var(--f-mono)" }}>{lbl}</span>
                  <span style={{ fontSize:12, fontFamily:"var(--f-mono)", color:col||"var(--text)" }}>{val}</span>
                </div>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function ModelRow({ label, sig, detail }) {
  const cls = SIG_CLS[sig]||"hold";
  return (
    <div style={{ display:"flex", alignItems:"center", justifyContent:"space-between", padding:"7px 10px", background:"var(--card2)", borderRadius:"var(--r)" }}>
      <span style={{ fontSize:11, color:"var(--text2)" }}>{label}</span>
      <div style={{ display:"flex", alignItems:"center", gap:8 }}>
        <span style={{ fontSize:10, color:"var(--text3)", fontFamily:"var(--f-mono)" }}>{detail}</span>
        <span className={`sig ${cls}`} style={{ fontSize:9 }}>{sig}</span>
      </div>
    </div>
  );
}

export default function StockPage() {
  return <Suspense fallback={<div className="loader-c"><div className="spinner" /></div>}><StockContent /></Suspense>;
}
