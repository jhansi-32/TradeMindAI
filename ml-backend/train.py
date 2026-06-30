"""
TradeMindAI — Model Training Pipeline
Run: python train.py
Trains: Linear Regression + Random Forest + PyTorch LSTM
Saves all models to ./models/
"""

import os, joblib, numpy as np, pandas as pd, yfinance as yf
from sklearn.linear_model import LinearRegression
from sklearn.ensemble import RandomForestClassifier
from sklearn.preprocessing import StandardScaler
from sklearn.model_selection import train_test_split
from sklearn.metrics import classification_report, r2_score
import ta

MODEL_DIR = "models"
os.makedirs(MODEL_DIR, exist_ok=True)

SYMBOLS = [
    "TCS.NS","INFY.NS","RELIANCE.NS","HDFCBANK.NS","WIPRO.NS",
    "TECHM.NS","HCLTECH.NS","ICICIBANK.NS","BAJFINANCE.NS","TITAN.NS"
]

FEATURES = [
    "sma_20","sma_50","ema_12","ema_26","macd","macd_sig","macd_hist",
    "adx","rsi","stoch_k","stoch_d","willi_r","bb_pct","bb_width","atr",
    "obv","vol_ratio","cmf","ret_1d","ret_5d","ret_20d","golden"
]


# ── Indicator engineering ─────────────────────────────────────────────────────
def add_indicators(df):
    df = df.copy()
    if isinstance(df.columns, pd.MultiIndex):
        df.columns = df.columns.get_level_values(0)
    df.dropna(inplace=True)

    df["sma_20"]  = ta.trend.sma_indicator(df["Close"], 20)
    df["sma_50"]  = ta.trend.sma_indicator(df["Close"], 50)
    df["ema_12"]  = ta.trend.ema_indicator(df["Close"], 12)
    df["ema_26"]  = ta.trend.ema_indicator(df["Close"], 26)
    macd          = ta.trend.MACD(df["Close"])
    df["macd"]    = macd.macd()
    df["macd_sig"]= macd.macd_signal()
    df["macd_hist"]= macd.macd_diff()
    df["adx"]     = ta.trend.ADXIndicator(df["High"], df["Low"], df["Close"]).adx()
    df["rsi"]     = ta.momentum.RSIIndicator(df["Close"]).rsi()
    s             = ta.momentum.StochasticOscillator(df["High"], df["Low"], df["Close"])
    df["stoch_k"] = s.stoch()
    df["stoch_d"] = s.stoch_signal()
    df["willi_r"] = ta.momentum.WilliamsRIndicator(df["High"], df["Low"], df["Close"]).williams_r()
    bb            = ta.volatility.BollingerBands(df["Close"])
    df["bb_pct"]  = bb.bollinger_pband()
    df["bb_width"]= bb.bollinger_wband()
    df["atr"]     = ta.volatility.AverageTrueRange(df["High"], df["Low"], df["Close"]).average_true_range()
    df["obv"]     = ta.volume.OnBalanceVolumeIndicator(df["Close"], df["Volume"]).on_balance_volume()
    df["vol_sma"] = df["Volume"].rolling(20).mean()
    df["vol_ratio"]= df["Volume"] / df["vol_sma"]
    df["cmf"]     = ta.volume.ChaikinMoneyFlowIndicator(df["High"], df["Low"], df["Close"], df["Volume"]).chaikin_money_flow()
    df["ret_1d"]  = df["Close"].pct_change(1)
    df["ret_5d"]  = df["Close"].pct_change(5)
    df["ret_20d"] = df["Close"].pct_change(20)
    df["golden"]  = (df["sma_20"] > df["sma_50"]).astype(int)
    df.dropna(inplace=True)
    return df


def make_labels(df, thr=0.015):
    fr  = df["Close"].shift(-5) / df["Close"] - 1
    lbl = pd.Series(1, index=df.index)
    lbl[fr > thr]  = 2   # BUY
    lbl[fr < -thr] = 0   # SELL
    return lbl


def fetch_all():
    frames = []
    for sym in SYMBOLS:
        print(f"  Fetching {sym}...", end=" ", flush=True)
        try:
            raw = yf.download(sym, period="5y", auto_adjust=True, progress=False)
            if len(raw) < 250:
                print("skip (insufficient data)")
                continue
            df = add_indicators(raw)
            df["label"] = make_labels(df)
            df.dropna(inplace=True)
            frames.append(df)
            print(f"✓  {len(df)} rows")
        except Exception as e:
            print(f"✗  {e}")
    return pd.concat(frames, ignore_index=True)


# ── 1. Linear Regression ──────────────────────────────────────────────────────
def train_lr(df):
    print("\n1/3  Linear Regression (next-day price)...")
    X = df[FEATURES].values
    y = df["Close"].shift(-1).reindex(df.index).ffill().values
    X, y = X[:-1], y[:-1]

    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, shuffle=False)
    sc = StandardScaler()
    lr = LinearRegression()
    lr.fit(sc.fit_transform(Xtr), ytr)

    r2 = r2_score(yte, lr.predict(sc.transform(Xte)))
    print(f"   R² score : {r2:.4f}")

    joblib.dump(lr, f"{MODEL_DIR}/lr_model.pkl")
    joblib.dump(sc, f"{MODEL_DIR}/lr_scaler.pkl")
    print("   ✓ Saved  lr_model.pkl + lr_scaler.pkl")


# ── 2. Random Forest ──────────────────────────────────────────────────────────
def train_rf(df):
    print("\n2/3  Random Forest (BUY/SELL/HOLD classifier)...")
    X  = df[FEATURES].values
    y  = df["label"].astype(int).values

    Xtr, Xte, ytr, yte = train_test_split(X, y, test_size=0.2, shuffle=False)
    sc = StandardScaler()
    rf = RandomForestClassifier(
        n_estimators    = 300,
        max_depth       = 12,
        min_samples_leaf= 5,
        class_weight    = "balanced",
        random_state    = 42,
        n_jobs          = -1,
    )
    rf.fit(sc.fit_transform(Xtr), ytr)
    print(classification_report(yte, rf.predict(sc.transform(Xte)), target_names=["SELL","HOLD","BUY"]))

    joblib.dump(rf, f"{MODEL_DIR}/rf_model.pkl")
    joblib.dump(sc, f"{MODEL_DIR}/rf_scaler.pkl")

    fi = pd.Series(rf.feature_importances_, index=FEATURES).sort_values(ascending=False)
    fi.to_csv(f"{MODEL_DIR}/feature_importance.csv")
    print("   ✓ Saved  rf_model.pkl + rf_scaler.pkl + feature_importance.csv")


# ── 3. PyTorch LSTM ───────────────────────────────────────────────────────────
def train_lstm(df):
    print("\n3/3  LSTM (PyTorch — 60-day sequence → 7-day forecast)...")
    try:
        import torch
        import torch.nn as nn
        from torch.utils.data import DataLoader, TensorDataset
        from utils.lstm_model import StockLSTM, save_model
    except ImportError:
        print("   PyTorch not found — skipping LSTM")
        print("   Install: pip install torch --index-url https://download.pytorch.org/whl/cpu")
        return

    SEQ_LEN = 60
    sc_X    = StandardScaler()
    sc_y    = StandardScaler()
    X_s     = sc_X.fit_transform(df[FEATURES].values)
    y_s     = sc_y.fit_transform(df[["Close"]].values).ravel()

    seqs, labs = [], []
    for i in range(SEQ_LEN, len(X_s) - 7):
        seqs.append(X_s[i - SEQ_LEN : i])
        labs.append(float(y_s[i : i + 7].mean()))

    seqs = np.array(seqs, dtype=np.float32)
    labs = np.array(labs, dtype=np.float32)

    split   = int(len(seqs) * 0.8)
    X_tr    = torch.from_numpy(seqs[:split])
    y_tr    = torch.from_numpy(labs[:split])
    X_te    = torch.from_numpy(seqs[split:])
    y_te    = torch.from_numpy(labs[split:])

    train_ds = TensorDataset(X_tr, y_tr)
    train_dl = DataLoader(train_ds, batch_size=64, shuffle=True)

    model     = StockLSTM(input_size=len(FEATURES))
    criterion = nn.MSELoss()
    optimizer = torch.optim.Adam(model.parameters(), lr=1e-3)
    scheduler = torch.optim.lr_scheduler.ReduceLROnPlateau(optimizer, patience=5, factor=0.5)

    best_val   = float("inf")
    patience   = 0
    MAX_EPOCHS = 80
    PATIENCE   = 12

    print(f"   Training {MAX_EPOCHS} epochs (early stop patience={PATIENCE})...")
    for epoch in range(1, MAX_EPOCHS + 1):
        model.train()
        train_loss = 0.0
        for Xb, yb in train_dl:
            optimizer.zero_grad()
            loss = criterion(model(Xb), yb)
            loss.backward()
            nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            train_loss += loss.item()

        model.eval()
        with torch.no_grad():
            val_loss = criterion(model(X_te), y_te).item()

        scheduler.step(val_loss)

        if epoch % 10 == 0 or epoch == 1:
            print(f"   Epoch {epoch:3d} | train={train_loss/len(train_dl):.5f} | val={val_loss:.5f}")

        if val_loss < best_val:
            best_val = val_loss
            patience = 0
            save_model(model, f"{MODEL_DIR}/lstm_best.pt")
        else:
            patience += 1
            if patience >= PATIENCE:
                print(f"   Early stop at epoch {epoch}")
                break

    # Save scalers
    joblib.dump(sc_X, f"{MODEL_DIR}/lstm_scaler_X.pkl")
    joblib.dump(sc_y, f"{MODEL_DIR}/lstm_scaler_y.pkl")
    print(f"   Best val MSE : {best_val:.5f}")
    print("   ✓ Saved  lstm_best.pt + lstm_scaler_X.pkl + lstm_scaler_y.pkl")


# ── Main ──────────────────────────────────────────────────────────────────────
if __name__ == "__main__":
    print("=" * 55)
    print("  TradeMindAI — Model Training Pipeline")
    print("=" * 55)
    print(f"\nFetching data for {len(SYMBOLS)} NSE stocks (5 years each)...")

    df = fetch_all()
    print(f"\nTotal dataset : {len(df):,} rows across {len(SYMBOLS)} stocks\n")

    train_lr(df)
    train_rf(df)
    train_lstm(df)

    print("\n" + "=" * 55)
    print("  All models saved to ./models/")
    print("  Next: uvicorn app:app --reload --port 8000")
    print("=" * 55)
