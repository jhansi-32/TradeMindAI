# TradeMindAI 🧠📈
### AI-Powered Stock Analysis & Trading Signal Platform

> A full-stack ML system that combines **Random Forest**, **LSTM**, and **FinBERT NLP** to generate real-time BUY/SELL/HOLD signals for NSE stocks — with a live Next.js 14 dashboard, FastAPI ML backend, and Node.js/Express/MongoDB REST API.

---

## 🎯 What It Does

TradeMindAI fetches historical NSE stock data, engineers 22+ technical indicators, runs three ML models in parallel, and produces a **composite confidence-weighted signal** with full transparency:

| Model | Role | Weight |
|-------|------|--------|
| Random Forest (300 trees) | BUY/SELL/HOLD classification | 45% |
| LSTM (60-day sequence) | 7-day trend forecasting | 30% |
| Linear Regression | Next-day price target | 25% |

**FinBERT NLP** (pre-trained on financial text) runs separately on live news headlines and provides a sentiment overlay.

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────┐
│                   Next.js 14 Frontend                    │
│   Dashboard · Scan · Stock Detail · Backtest · Alerts   │
└──────────────────────┬──────────────────────────────────┘
                       │ /api/* (Next.js rewrites)
┌──────────────────────▼──────────────────────────────────┐
│              Node.js / Express Backend                   │
│         JWT Auth · Watchlist · Alerts · MongoDB          │
└──────────────────────┬──────────────────────────────────┘
                       │ HTTP proxy to ML service
┌──────────────────────▼──────────────────────────────────┐
│                 FastAPI ML Backend                       │
│   Random Forest · LSTM · Linear Regression · FinBERT    │
│            yfinance · ta · scikit-learn                  │
└─────────────────────────────────────────────────────────┘
```

---

## ✨ Features

### ML Engine
- **22 technical indicators** — RSI, MACD, SMA/EMA (20/50/200), Bollinger Bands, ADX, Stochastic, Williams %R, OBV, CMF, ATR, Volume Ratio
- **Random Forest classifier** trained on 5 years of 10 NSE stocks (50,000+ rows)
- **LSTM** with 60-day lookback window for sequence-based trend forecasting
- **FinBERT** — HuggingFace financial NLP model for news sentiment scoring
- **Composite signal engine** — weighted combination with confidence score (0–100)
- **Backtesting engine** — simulate ₹1L investment, computes return, Sharpe ratio, win rate, alpha vs buy-and-hold

### Frontend (Next.js 14 App Router)
- **Dashboard** — market status, watchlist overview, stock grid
- **Market Scan** — one-click scan of 15 NSE stocks, sortable by signal/score
- **Stock Detail** — candlestick chart + RSI/Volume toggle, model breakdown, FinBERT sentiment panel
- **Backtest** — equity curve chart, trade log, KPI cards (total return, alpha, Sharpe, max drawdown)
- **Watchlist** — add/remove stocks, one-click signal view
- **Alerts** — price threshold alerts and ML signal-based alerts

### Backend
- JWT authentication (register/login/me)
- MongoDB watchlist & alert persistence
- Node.js proxies all ML calls (single origin for the frontend)
- FastAPI with lazy model loading (models loaded once on first request)

---

## 🗂️ Project Structure

```
trademindai/
│
├── ml-backend/                  ← Python FastAPI
│   ├── app.py                   ← All API endpoints
│   ├── train.py                 ← Training pipeline (run once)
│   ├── requirements.txt
│   ├── models/                  ← Saved .pkl and .keras files (git-ignored)
│   └── utils/
│       ├── sentiment.py         ← FinBERT NLP
│       └── backtest.py          ← Strategy simulation engine
│
├── node-backend/                ← Node.js Express
│   ├── server.js
│   ├── middleware/auth.js       ← JWT verification
│   ├── models/
│   │   ├── User.js
│   │   └── WatchlistAlert.js
│   └── routes/
│       ├── auth.js              ← Register / Login / Me
│       ├── watchlist.js         ← CRUD watchlist
│       ├── alerts.js            ← CRUD alerts
│       └── mlProxy.js           ← Proxy to FastAPI
│
└── frontend/                    ← Next.js 14 (App Router)
    ├── app/
    │   ├── layout.jsx           ← Root layout + fonts
    │   ├── page.jsx             ← Redirect to /dashboard
    │   ├── globals.css          ← Bloomberg terminal dark theme
    │   ├── (auth)/login/        ← Login & Register
    │   └── (dashboard)/
    │       ├── layout.jsx       ← Sidebar wrapper
    │       ├── dashboard/       ← Overview page
    │       ├── scan/            ← Market scan table
    │       ├── stock/           ← Stock detail + charts
    │       ├── backtest/        ← P&L simulation
    │       ├── watchlist/       ← Stock tracker
    │       └── alerts/          ← Price & signal alerts
    ├── components/Sidebar.jsx
    └── lib/api.js               ← Axios API service layer
```

---

## 🚀 Setup & Run

### Prerequisites
- Python 3.10+
- Node.js 18+
- MongoDB Atlas account (free tier works)
- NewsAPI key (optional, free at newsapi.org)

---

### Step 1 — Clone & setup

```bash
git clone https://github.com/jhansi-32/trademindai.git
cd trademindai
```

---

### Step 2 — ML Backend

```bash
cd ml-backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate          # Windows
# source venv/bin/activate     # Mac/Linux

# Install dependencies
pip install -r requirements.txt

# Copy env file
copy .env.example .env         # Windows
# cp .env.example .env         # Mac/Linux

# Train all models (takes 10–20 min first time)
python train.py

# Start FastAPI server
uvicorn app:app --reload --port 8000
```

> ✅ FastAPI docs available at http://localhost:8000/docs

**What `train.py` does:**
1. Downloads 5 years of data for 10 NSE stocks via `yfinance`
2. Engineers 22 technical indicators using the `ta` library
3. Trains Linear Regression → saves `lr_model.pkl`
4. Trains Random Forest (300 trees) → saves `rf_model.pkl`
5. Trains LSTM (if TensorFlow available) → saves `lstm_model.keras`

---

### Step 3 — Node.js Backend

```bash
cd ../node-backend

npm install

# Setup environment
copy .env.example .env

# Edit .env — add your MongoDB URI and JWT secret:
# MONGO_URI=mongodb+srv://user:pass@cluster.mongodb.net/trademindai
# JWT_SECRET=any_long_random_string_here

npm run dev
```

> ✅ Node server running at http://localhost:5000

---

### Step 4 — Frontend

```bash
cd ../frontend

npm install

npm run dev
```

> ✅ Open http://localhost:3000

---

## 🔌 API Reference

### ML Backend (FastAPI — port 8000)

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/stocks` | List all NSE stocks |
| GET | `/api/predict?symbol=TCS.NS&period=1y` | Composite ML signal |
| GET | `/api/history?symbol=TCS.NS&period=6mo` | OHLCV + indicators for charts |
| GET | `/api/sentiment?symbol=TCS.NS&name=Tata` | FinBERT news sentiment |
| GET | `/api/backtest?symbol=TCS.NS&period=1y&capital=100000` | Strategy backtest |
| GET | `/api/scan` | Scan all 15 stocks |

### Node.js Backend (Express — port 5000)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/register` | ❌ | Register |
| POST | `/api/auth/login` | ❌ | Login → JWT |
| GET | `/api/auth/me` | ✅ | Current user |
| GET | `/api/watchlist` | ✅ | Get watchlist |
| POST | `/api/watchlist` | ✅ | Add stock |
| DELETE | `/api/watchlist/:symbol` | ✅ | Remove stock |
| GET | `/api/alerts` | ✅ | Get alerts |
| POST | `/api/alerts` | ✅ | Create alert |
| DELETE | `/api/alerts/:id` | ✅ | Delete alert |
| GET | `/api/ml/*` | ❌ | Proxy to FastAPI |

---

## 📊 ML Model Details

### Feature Engineering (22 indicators)

```python
Trend:     SMA(20), SMA(50), EMA(12), EMA(26), MACD, MACD Signal, MACD Hist, ADX
Momentum:  RSI(14), Stochastic %K/%D, Williams %R
Volatility: Bollinger Band %, BB Width, ATR
Volume:    OBV, Volume Ratio (vs 20d SMA), CMF
Price:     1d return, 5d return, 20d return, Golden Cross flag
```

### Label Generation

```python
# 5-day forward return > 1.5%  → BUY  (label=2)
# 5-day forward return < -1.5% → SELL (label=0)
# Otherwise                    → HOLD (label=1)
```

### Composite Signal Formula

```python
score = (RF_signal × 0.45) + (LSTM_signal × 0.30) + (LR_signal × 0.25)

BUY  if score > 0.60
SELL if score < 0.40
HOLD otherwise
```

### Backtest Assumptions
- 0.1% commission per trade (realistic for NSE retail)
- No leverage / margin
- Full capital deployed per BUY signal
- Benchmark: buy-and-hold same stock for same period

---

## 🌐 Deployment

### ML Backend → Render
1. Create a new **Web Service** on Render
2. Set **Build Command**: `pip install -r requirements.txt`
3. Set **Start Command**: `uvicorn app:app --host 0.0.0.0 --port $PORT`
4. Add env var: `NEWS_API_KEY`
5. **Important**: Run `python train.py` locally, then upload the `models/` folder to Render disk or use Render Persistent Disk

### Node.js Backend → Render
1. New Web Service → `npm install` build, `node server.js` start
2. Add env vars: `MONGO_URI`, `JWT_SECRET`, `ML_API_URL` (Render URL of FastAPI)

### Frontend → Vercel
1. Import from GitHub, framework: **Next.js**
2. Add env var: `NEXT_PUBLIC_API_URL` = Node.js Render URL
3. Update `next.config.js` rewrites to use the Render URL in production

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Next.js 14, React 18, Recharts, Lucide React |
| Styling | Pure CSS (custom design system, Bloomberg terminal aesthetic) |
| Node Backend | Express.js, MongoDB, Mongoose, JWT, bcryptjs |
| ML Backend | FastAPI, Python 3.10 |
| ML Models | scikit-learn (RF, LR), TensorFlow/Keras (LSTM) |
| NLP | HuggingFace Transformers, FinBERT |
| Data | yfinance (NSE historical), ta (technical indicators) |
| Database | MongoDB Atlas |
| Deployment | Vercel (frontend), Render (backends), MongoDB Atlas (DB) |

---

## 📝 Resume Description

> *Built TradeMindAI — a full-stack AI stock analysis platform for NSE India combining Random Forest, LSTM, and FinBERT NLP sentiment analysis; engineered 22 technical indicators (RSI, MACD, Bollinger Bands, ADX) to generate composite BUY/SELL/HOLD signals with confidence scoring; developed FastAPI ML backend, Node.js/Express/MongoDB REST API with JWT auth, and Next.js 14 dashboard with candlestick charts, market scanner, and P&L backtesting engine; deployed on Vercel + Render*

---

## ⚠️ Disclaimer

TradeMindAI is a **portfolio/educational project**. Signals are not financial advice. Do not make real investment decisions based on this tool. Stock market predictions are inherently uncertain — the purpose of this project is to demonstrate ML engineering and full-stack development skills, not to beat the market.

---

## 👩‍💻 Author

**Jhansi** — [github.com/jhansi-32](https://github.com/jhansi-32)

Engineering student · Full-Stack Developer · ML Enthusiast · Hyderabad, India
