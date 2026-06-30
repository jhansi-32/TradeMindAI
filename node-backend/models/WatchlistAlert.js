// models/Watchlist.js
const mongoose = require("mongoose");
const ws = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  symbol: { type: String, required: true, uppercase: true },
  name:   { type: String, required: true },
  sector: { type: String, default: "" },
  notes:  { type: String, default: "" }
}, { timestamps: true });
ws.index({ userId: 1, symbol: 1 }, { unique: true });
const Watchlist = mongoose.model("Watchlist", ws);

const as = new mongoose.Schema({
  userId:    { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  symbol:    { type: String, required: true, uppercase: true },
  name:      { type: String, required: true },
  type:      { type: String, enum: ["price_above", "price_below", "signal_buy", "signal_sell"], required: true },
  threshold: { type: Number },
  active:    { type: Boolean, default: true },
  triggered: { type: Boolean, default: false }
}, { timestamps: true });
const Alert = mongoose.model("Alert", as);

module.exports = { Watchlist, Alert };
