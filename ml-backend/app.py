"""
TradeMindAI — FastAPI ML Backend  v2.1
Run: uvicorn app:app --reload --port 8000
Models: Linear Regression + Random Forest + PyTorch LSTM + FinBERT
"""

import os, joblib, numpy as np, pandas as pd, yfinance as yf
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import ta

app = FastAPI(title="TradeMindAI ML API", version="2.1.0")
app.add_middleware(CORSMiddleware, allow_origins=["*"], allow_methods=["*"], allow_headers=["*"])

MODEL_DIR   = os.path.join(os.path.dirname(__file__), "models")
LABEL_MAP   = {0: "SELL", 1: "HOLD", 2: "BUY"}
LABEL_COLOR = {"BUY": "#00FF88", "HOLD": "#FFAB00", "SELL": "#FF2D55"}

NSE_STOCKS = [
    {"symbol":"TCS.NS",        "name":"Tata Consultancy Services", "sector":"IT"},
    {"symbol":"INFY.NS",       "name":"Infosys",                   "sector":"IT"},
    {"symbol":"RELIANCE.NS",   "name":"Reliance Industries",       "sector":"Energy"},
    {"symbol":"HDFCBANK.NS",   "name":"HDFC Bank",                 "sector":"Banking"},
    {"symbol":"WIPRO.NS",      "name":"Wipro",                     "sector":"IT"},
    {"symbol":"TECHM.NS",      "name":"Tech Mahindra",             "sector":"IT"},
    {"symbol":"HCLTECH.NS",    "name":"HCL Technologies",          "sector":"IT"},
    {"symbol":"ICICIBANK.NS",  "name":"ICICI Bank",                "sector":"Banking"},
    {"symbol":"BAJFINANCE.NS", "name":"Bajaj Finance",             "sector":"Finance"},
    {"symbol":"TITAN.NS",      "name":"Titan Company",             "sector":"Consumer"},
    {"symbol":"ADANIENT.NS",   "name":"Adani Enterprises",         "sector":"Conglomerate"},
    {"symbol":"MARUTI.NS",     "name":"Maruti Suzuki",             "sector":"Auto"},
    {"symbol":"AXISBANK.NS",   "name":"Axis Bank",                 "sector":"Banking"},
    {"symbol":"SUNPHARMA.NS",  "name":"Sun Pharma",                "sector":"Pharma"},
    {"symbol":"LTIM.NS",       "name":"LTIMindtree",               "sector":"IT"},
]

FEATURES = [
    "sma_20","sma_50","ema_12","ema_26","macd","macd_sig","macd_hist",
    "adx","rsi","stoch_k","stoch_d","willi_r","bb_pct","bb_width","atr",
    "obv","vol_ratio","cmf","ret_1d","ret_5d","ret_20d","golden"
]

SEQ_LEN = 60


# ── Indicators ────────────────────────────────────────────────────────────────
def add_indicators(df):
    df = df.copy()
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)
    df.dropna(inplace=True)

    df["sma_20"]   = ta.trend.sma_indicator(df["Close"], 20)
    df["sma_50"]   = ta.trend.sma_indicator(df["Close"], 50)
    df["ema_12"]   = ta.trend.ema_indicator(df["Close"], 12)
    df["ema_26"]   = ta.trend.ema_indicator(df["Close"], 26)
    macd           = ta.trend.MACD(df["Close"])
    df["macd"]     = macd.macd()
    df["macd_sig"] = macd.macd_signal()
    df["macd_hist"]= macd.macd_diff()
    df["adx"]      = ta.trend.ADXIndicator(df["High"], df["Low"], df["Close"]).adx()
    df["rsi"]      = ta.momentum.RSIIndicator(df["Close"]).rsi()
    s              = ta.momentum.StochasticOscillator(df["High"], df["Low"], df["Close"])
    df["stoch_k"]  = s.stoch()
    df["stoch_d"]  = s.stoch_signal()
    df["willi_r"]  = ta.momentum.WilliamsRIndicator(df["High"], df["Low"], df["Close"]).williams_r()
    bb             = ta.volatility.BollingerBands(df["Close"])
    df["bb_pct"]   = bb.bollinger_pband()
    df["bb_width"] = bb.bollinger_wband()
    df["atr"]      = ta.volatility.AverageTrueRange(df["High"], df["Low"], df["Close"]).average_true_range()
    df["obv"]      = ta.volume.OnBalanceVolumeIndicator(df["Close"], df["Volume"]).on_balance_volume()
    df["vol_sma"]  = df["Volume"].rolling(20).mean()
    df["vol_ratio"]= df["Volume"] / df["vol_sma"]
    df["cmf"]      = ta.volume.ChaikinMoneyFlowIndicator(df["High"], df["Low"], df["Close"], df["Volume"]).chaikin_money_flow()
    df["ret_1d"]   = df["Close"].pct_change(1)
    df["ret_5d"]   = df["Close"].pct_change(5)
    df["ret_20d"]  = df["Close"].pct_change(20)
    df["golden"]   = (df["sma_20"] > df["sma_50"]).astype(int)
    df.dropna(inplace=True)
    return df


# ── Model loading (lazy, loaded once) ─────────────────────────────────────────
_MODELS = {}

def get_models():
    if not _MODELS:
        # LR
        for k, f in [("lr","lr_model.pkl"),("lr_sc","lr_scaler.pkl"),
                     ("rf","rf_model.pkl"),("rf_sc","rf_scaler.pkl")]:
            p = os.path.join(MODEL_DIR, f)
            if os.path.exists(p):
                _MODELS[k] = joblib.load(p)

        # PyTorch LSTM
        lstm_path = os.path.join(MODEL_DIR, "lstm_best.pt")
        sc_X_path = os.path.join(MODEL_DIR, "lstm_scaler_X.pkl")
        sc_y_path = os.path.join(MODEL_DIR, "lstm_scaler_y.pkl")
        if os.path.exists(lstm_path):
            try:
                from utils.lstm_model import load_model
                import torch
                _MODELS["lstm"]    = load_model(lstm_path)
                _MODELS["lstm_sx"] = joblib.load(sc_X_path)
                _MODELS["lstm_sy"] = joblib.load(sc_y_path)
                _MODELS["torch"]   = torch
                print("✓ PyTorch LSTM loaded")
            except Exception as e:
                print(f"✗ LSTM load failed: {e}")

    return _MODELS


# ── Core prediction ────────────────────────────────────────────────────────────
def predict_stock(symbol: str, period: str = "1y") -> dict:
    raw = yf.download(symbol, period=period, auto_adjust=True, progress=False)
    if raw.empty or len(raw) < 60:
        raise ValueError(f"Insufficient data for {symbol}")

    df     = add_indicators(raw)
    latest = df[FEATURES].iloc[-1:].values
    models = get_models()
    s2v    = {"BUY": 1.0, "HOLD": 0.5, "SELL": 0.0}
    result = {
        "symbol":        symbol,
        "current_price": round(float(df["Close"].iloc[-1]), 2),
        "signals":       {},
    }
    score, tw = 0.0, 0.0

    # ── Random Forest ──────────────────────────────────────────────────────────
    if "rf" in models:
        X  = models["rf_sc"].transform(latest)
        p  = models["rf"].predict_proba(X)[0]
        c  = int(np.argmax(p))
        sig= LABEL_MAP[c]
        result["signals"]["random_forest"] = {
            "signal":     sig,
            "confidence": round(float(p[c]) * 100, 1),
            "sell_prob":  round(float(p[0]) * 100, 1),
            "hold_prob":  round(float(p[1]) * 100, 1),
            "buy_prob":   round(float(p[2]) * 100, 1),
        }
        score += s2v[sig] * 0.45
        tw    += 0.45

    # ── Linear Regression ─────────────────────────────────────────────────────
    if "lr" in models:
        X  = models["lr_sc"].transform(latest)
        pt = float(models["lr"].predict(X)[0])
        up = (pt - result["current_price"]) / result["current_price"] * 100
        sig= "BUY" if up > 1.5 else "SELL" if up < -1.5 else "HOLD"
        result["signals"]["linear_regression"] = {
            "signal":       sig,
            "price_target": round(pt, 2),
            "upside_pct":   round(up, 2),
        }
        score += s2v[sig] * 0.25
        tw    += 0.25

    # ── PyTorch LSTM ───────────────────────────────────────────────────────────
    if "lstm" in models and len(df) >= SEQ_LEN:
        try:
            torch  = models["torch"]
            Xa     = df[FEATURES].values
            seq_s  = models["lstm_sx"].transform(Xa[-SEQ_LEN:])
            seq_t  = torch.from_numpy(seq_s.astype(np.float32)).unsqueeze(0)

            models["lstm"].eval()
            with torch.no_grad():
                pred_norm = models["lstm"](seq_t).item()

            pred_price = float(models["lstm_sy"].inverse_transform([[pred_norm]])[0][0])
            trend_pct  = (pred_price - result["current_price"]) / result["current_price"] * 100
            sig        = "BUY" if trend_pct > 1.5 else "SELL" if trend_pct < -1.5 else "HOLD"

            result["signals"]["lstm"] = {
                "signal":      sig,
                "forecast_7d": round(pred_price, 2),
                "trend_pct":   round(trend_pct, 2),
            }
            score += s2v[sig] * 0.30
            tw    += 0.30
        except Exception as e:
            print(f"LSTM inference error: {e}")

    # ── Composite signal ───────────────────────────────────────────────────────
    if tw > 0:
        score /= tw
    cs = "BUY" if score > 0.6 else "SELL" if score < 0.4 else "HOLD"
    result["composite"] = {
        "signal": cs,
        "score":  round(score * 100, 1),
        "color":  LABEL_COLOR[cs],
    }

    # ── Technicals snapshot ────────────────────────────────────────────────────
    last = df.iloc[-1]
    result["technicals"] = {
        "rsi":      round(float(last["rsi"]),      1),
        "macd":     round(float(last["macd"]),      3),
        "macd_sig": round(float(last["macd_sig"]),  3),
        "adx":      round(float(last["adx"]),       1),
        "bb_pct":   round(float(last["bb_pct"]) * 100, 1),
        "sma_20":   round(float(last["sma_20"]),    2),
        "sma_50":   round(float(last["sma_50"]),    2),
        "vol_ratio":round(float(last["vol_ratio"]), 2),
        "atr":      round(float(last["atr"]),       2),
    }
    return result


# ── Routes ────────────────────────────────────────────────────────────────────
@app.get("/")
def root():
    m = get_models()
    return {
        "service":      "TradeMindAI ML API",
        "version":      "2.1.0",
        "models_ready": {
            "linear_regression": "lr" in m,
            "random_forest":     "rf" in m,
            "lstm_pytorch":      "lstm" in m,
            "finbert":           True,           # loaded on first sentiment call
        }
    }

@app.get("/api/stocks")
def stocks():
    return {"stocks": NSE_STOCKS}

@app.get("/api/predict")
def predict(symbol: str = Query(...), period: str = Query("1y")):
    try:
        return predict_stock(symbol.upper(), period)
    except ValueError as e:
        raise HTTPException(404, str(e))
    except Exception as e:
        raise HTTPException(500, str(e))

@app.get("/api/history")
def history(symbol: str = Query(...), period: str = Query("6mo")):
    raw = yf.download(symbol.upper(), period=period, auto_adjust=True, progress=False)
    if raw.empty:
        raise HTTPException(404, "No data found")
    df = add_indicators(raw)
    candles = []
    for idx, r in df.iterrows():
        candles.append({
            "date":     str(idx.date()),
            "open":     round(float(r["Open"]),   2),
            "high":     round(float(r["High"]),   2),
            "low":      round(float(r["Low"]),    2),
            "close":    round(float(r["Close"]),  2),
            "volume":   int(r["Volume"]),
            "sma_20":   round(float(r["sma_20"]), 2) if not pd.isna(r["sma_20"]) else None,
            "sma_50":   round(float(r["sma_50"]), 2) if not pd.isna(r["sma_50"]) else None,
            "rsi":      round(float(r["rsi"]),    1) if not pd.isna(r["rsi"])    else None,
            "macd":     round(float(r["macd"]),   3) if not pd.isna(r["macd"])   else None,
            "bb_upper": round(float(r.get("bb_upper", float("nan"))), 2) if "bb_upper" in r and not pd.isna(r.get("bb_upper")) else None,
            "bb_lower": round(float(r.get("bb_lower", float("nan"))), 2) if "bb_lower" in r and not pd.isna(r.get("bb_lower")) else None,
        })
    return {"symbol": symbol, "period": period, "candles": candles}

@app.get("/api/sentiment")
def sentiment(symbol: str = Query(...), name: str = Query("")):
    from utils.sentiment import fetch_sentiment
    return fetch_sentiment(symbol.upper(), name or symbol.replace(".NS", ""))

@app.get("/api/backtest")
def backtest(
    symbol:  str   = Query(...),
    period:  str   = Query("1y"),
    capital: float = Query(100000),
):
    from utils.backtest import run_backtest
    try:
        return run_backtest(symbol.upper(), period, capital, get_models())
    except ValueError as e:
        raise HTTPException(404, str(e))
    except Exception as e:
        raise HTTPException(500, str(e))

@app.get("/api/scan")
def scan():
    results = []
    for s in NSE_STOCKS:
        try:
            p = predict_stock(s["symbol"], "6mo")
            results.append({
                **s,
                "price":  p["current_price"],
                "signal": p["composite"]["signal"],
                "score":  p["composite"]["score"],
                "color":  p["composite"]["color"],
                "rsi":    p["technicals"]["rsi"],
            })
        except Exception:
            continue
    return {"scan": sorted(results, key=lambda x: x["score"], reverse=True)}
