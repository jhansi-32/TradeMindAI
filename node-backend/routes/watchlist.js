// routes/watchlist.js
const { Router } = require("express");
const { Watchlist } = require("../models/WatchlistAlert");
const auth = require("../middleware/auth");
const wRouter = Router();
wRouter.use(auth);
wRouter.get("/",    async (req, res) => { res.json(await Watchlist.find({ userId: req.user._id }).sort("-createdAt")); });
wRouter.post("/",   async (req, res) => { try { res.status(201).json(await Watchlist.create({ ...req.body, userId: req.user._id })); } catch (e) { if (e.code === 11000) return res.status(409).json({ message: "Already in watchlist" }); res.status(500).json({ message: e.message }); } });
wRouter.delete("/:symbol", async (req, res) => { await Watchlist.findOneAndDelete({ userId: req.user._id, symbol: req.params.symbol.toUpperCase() }); res.json({ message: "Removed" }); });
module.exports = { watchlistRouter: wRouter };
