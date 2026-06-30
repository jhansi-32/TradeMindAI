"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { watchlistAPI, mlAPI } from "../../../lib/api";
import { BookmarkX, TrendingUp, Plus, Search } from "lucide-react";

export default function WatchlistPage() {
  const router = useRouter();
  const [watchlist, setWatchlist] = useState([]);
  const [stocks,    setStocks]    = useState([]);
  const [search,    setSearch]    = useState("");
  const [loading,   setLoading]   = useState(true);
  const [adding,    setAdding]    = useState(null);

  useEffect(() => {
    Promise.all([
      watchlistAPI.get().then(({ data }) => setWatchlist(data)),
      mlAPI.stocks().then(({ data }) => setStocks(data.stocks || [])),
    ]).finally(() => setLoading(false));
  }, []);

  const remove = async (symbol) => {
    await watchlistAPI.remove(symbol);
    setWatchlist(prev => prev.filter(w => w.symbol !== symbol));
  };

  const add = async (stock) => {
    if (watchlist.some(w => w.symbol === stock.symbol)) return;
    setAdding(stock.symbol);
    try {
      const { data } = await watchlistAPI.add({ symbol: stock.symbol, name: stock.name, sector: stock.sector });
      setWatchlist(prev => [...prev, data]);
    } catch (e) { console.error(e); }
    finally { setAdding(null); }
  };

  const inWl = (sym) => watchlist.some(w => w.symbol === sym);
  const filtered = stocks.filter(s =>
    s.name.toLowerCase().includes(search.toLowerCase()) ||
    s.symbol.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="fade">
      <div className="ph">
        <h1 className="ph-title">WATCHLIST</h1>
        <p className="ph-sub">Track your stocks · Click any row to view signals</p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 20 }}>
        {/* My Watchlist */}
        <div>
          <div className="card-label" style={{ marginBottom: 12 }}>
            My Watchlist ({watchlist.length})
          </div>
          {loading ? (
            <div className="loader-c"><div className="spinner" /></div>
          ) : watchlist.length === 0 ? (
            <div className="card" style={{ textAlign: "center", padding: "48px 20px" }}>
              <TrendingUp size={32} color="var(--text3)" style={{ margin: "0 auto 12px" }} />
              <p style={{ color: "var(--text3)", fontSize: 13 }}>No stocks added yet</p>
              <p style={{ color: "var(--text3)", fontSize: 12, marginTop: 6 }}>Search and add stocks from the right panel</p>
            </div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {watchlist.map(w => (
                <div key={w.symbol} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "14px 16px", cursor: "pointer" }}
                  onClick={() => router.push(`/stock?symbol=${w.symbol}`)}>
                  <div>
                    <div style={{ fontFamily: "var(--f-mono)", fontSize: 14, fontWeight: 600 }}>{w.symbol.replace(".NS", "")}</div>
                    <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 2 }}>{w.name}</div>
                    {w.sector && (
                      <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, color: "var(--text3)", background: "var(--card2)", padding: "2px 7px", borderRadius: 4, marginTop: 4, display: "inline-block" }}>{w.sector}</span>
                    )}
                  </div>
                  <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                    <button onClick={e => { e.stopPropagation(); router.push(`/stock?symbol=${w.symbol}`); }} className="btn btn-ghost" style={{ padding: "5px 10px", fontSize: 12 }}>
                      <TrendingUp size={12} /> Signal
                    </button>
                    <button onClick={e => { e.stopPropagation(); remove(w.symbol); }} className="btn btn-sell" style={{ padding: "5px 10px", fontSize: 12 }}>
                      <BookmarkX size={12} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Add stocks */}
        <div>
          <div className="card-label" style={{ marginBottom: 12 }}>Browse & Add Stocks</div>
          <div style={{ position: "relative", marginBottom: 12 }}>
            <Search size={14} color="var(--text3)" style={{ position: "absolute", left: 12, top: "50%", transform: "translateY(-50%)" }} />
            <input className="inp" placeholder="Search by name or symbol…" value={search} onChange={e => setSearch(e.target.value)} style={{ paddingLeft: 34 }} />
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 6, maxHeight: 500, overflowY: "auto" }}>
            {filtered.map(s => (
              <div key={s.symbol} className="card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 14px" }}>
                <div>
                  <div style={{ fontFamily: "var(--f-mono)", fontSize: 13, fontWeight: 600 }}>{s.symbol.replace(".NS", "")}</div>
                  <div style={{ fontSize: 12, color: "var(--text3)", marginTop: 1 }}>{s.name}</div>
                </div>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, color: "var(--text3)", background: "var(--card2)", padding: "2px 7px", borderRadius: 4 }}>{s.sector}</span>
                  {inWl(s.symbol) ? (
                    <span style={{ fontFamily: "var(--f-mono)", fontSize: 10, color: "var(--buy)", background: "var(--buy-dim)", padding: "4px 8px", borderRadius: 6, border: "1px solid rgba(0,255,136,0.2)" }}>WATCHING</span>
                  ) : (
                    <button onClick={() => add(s)} disabled={adding === s.symbol} className="btn btn-ghost" style={{ padding: "5px 10px", fontSize: 12 }}>
                      <Plus size={12} /> {adding === s.symbol ? "…" : "Add"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
