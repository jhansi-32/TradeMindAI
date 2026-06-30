"""utils/backtest.py — Strategy backtesting engine"""
import numpy as np, pandas as pd, yfinance as yf

def add_indicators_light(df):
    import ta
    if isinstance(df.columns, pd.MultiIndex): df.columns = df.columns.get_level_values(0)
    df["rsi"]  = ta.momentum.RSIIndicator(df["Close"]).rsi()
    macd       = ta.trend.MACD(df["Close"])
    df["macd"] = macd.macd(); df["macd_sig"] = macd.macd_signal()
    df.dropna(inplace=True); return df

FEAT = ["sma_20","sma_50","ema_12","ema_26","macd","macd_sig","macd_hist","adx","rsi",
        "stoch_k","stoch_d","willi_r","bb_pct","bb_width","atr","obv","vol_ratio","cmf",
        "ret_1d","ret_5d","ret_20d","golden"]

def run_backtest(symbol, period="1y", capital=100_000, models=None):
    raw = yf.download(symbol, period=period, auto_adjust=True, progress=False)
    if raw.empty or len(raw)<60: raise ValueError("Not enough data")
    df = add_indicators_light(raw.copy())

    signals = []
    if models and "rf" in models and all(f in df.columns for f in FEAT):
        try:
            X = models["rf_sc"].transform(df[FEAT].values)
            signals = models["rf"].predict(X).tolist()
        except: signals = []

    if not signals:
        for _,r in df.iterrows():
            rsi,m,ms = r["rsi"],r["macd"],r["macd_sig"]
            signals.append(2 if rsi<35 and m>ms else 0 if rsi>70 and m<ms else 1)

    df = df.iloc[:len(signals)].copy(); df["signal"] = signals
    cash,shares,pos = capital,0,None
    curve,trades = [],[]
    COMM = 0.001

    for idx,row in df.iterrows():
        price,sig = float(row["Close"]),int(row["signal"])
        if sig==2 and pos is None:
            qty = int(cash/price)
            if qty>0:
                cash -= qty*price*(1+COMM); shares=qty; pos="long"
                trades.append({"date":idx.strftime("%Y-%m-%d"),"action":"BUY","price":round(price,2),"qty":qty,"value":round(qty*price,2)})
        elif sig==0 and pos=="long":
            proc = shares*price*(1-COMM); pnl=proc-trades[-1]["value"]
            cash+=proc
            trades.append({"date":idx.strftime("%Y-%m-%d"),"action":"SELL","price":round(price,2),"qty":shares,"value":round(proc,2),"pnl":round(pnl,2)})
            shares=0; pos=None
        curve.append({"date":idx.strftime("%Y-%m-%d"),"equity":round(cash+shares*price,2),"price":round(price,2)})

    if pos=="long":
        fp=float(df["Close"].iloc[-1]); proc=shares*fp*(1-COMM)
        cash+=proc; trades.append({"date":df.index[-1].strftime("%Y-%m-%d"),"action":"SELL(close)","price":round(fp,2),"qty":shares,"value":round(proc,2),"pnl":round(proc-trades[-1]["value"],2)})

    bh = int(capital/float(df["Close"].iloc[0]))*float(df["Close"].iloc[-1])+(capital-int(capital/float(df["Close"].iloc[0]))*float(df["Close"].iloc[0]))
    bh_ret = (bh-capital)/capital*100
    final = curve[-1]["equity"]
    ret   = (final-capital)/capital*100
    sells = [t for t in trades if "SELL" in t["action"] and "pnl" in t]
    wins  = [t for t in sells if t["pnl"]>0]
    eq    = np.array([c["equity"] for c in curve])
    ret_s = pd.Series(eq).pct_change().dropna()
    sharpe = ret_s.mean()/ret_s.std()*np.sqrt(252) if ret_s.std()>0 else 0
    peak  = np.maximum.accumulate(eq)
    mdd   = float(((eq-peak)/peak*100).min())
    return {"symbol":symbol,"period":period,"initial_capital":capital,"final_equity":round(final,2),
            "total_return_pct":round(ret,2),"bh_return_pct":round(bh_ret,2),"alpha":round(ret-bh_ret,2),
            "total_trades":len(sells),"win_rate_pct":round(len(wins)/len(sells)*100,1) if sells else 0,
            "sharpe_ratio":round(float(sharpe),2),"max_drawdown_pct":round(mdd,2),
            "avg_pnl_per_trade":round(float(np.mean([t["pnl"] for t in sells])),2) if sells else 0,
            "equity_curve":curve,"trades":trades[-20:]}
