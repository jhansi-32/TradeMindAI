// routes/alerts.js
const { Router } = require("express");
const { Alert }  = require("../models/WatchlistAlert");
const auth       = require("../middleware/auth");
const aRouter    = Router();
aRouter.use(auth);
aRouter.get("/",    async (req, res) => { res.json(await Alert.find({ userId: req.user._id }).sort("-createdAt")); });
aRouter.post("/",   async (req, res) => { try { res.status(201).json(await Alert.create({ ...req.body, userId: req.user._id })); } catch (e) { res.status(500).json({ message: e.message }); } });
aRouter.delete("/:id", async (req, res) => { await Alert.findOneAndDelete({ _id: req.params.id, userId: req.user._id }); res.json({ message: "Deleted" }); });
module.exports = { alertsRouter: aRouter };
