const { Router } = require("express");
const axios      = require("axios");
const router     = Router();
const ML         = process.env.ML_API_URL || "http://localhost:8000";

const fwd = (path) => async (req, res) => {
  try {
    const { data } = await axios.get(`${ML}${path}`, { params: req.query, timeout: 30000 });
    res.json(data);
  } catch (e) {
    res.status(e.response?.status || 502).json({ message: e.response?.data?.detail || e.message });
  }
};

router.get("/stocks",    fwd("/api/stocks"));
router.get("/predict",   fwd("/api/predict"));
router.get("/history",   fwd("/api/history"));
router.get("/sentiment", fwd("/api/sentiment"));
router.get("/backtest",  fwd("/api/backtest"));
router.get("/scan",      fwd("/api/scan"));

module.exports = router;
