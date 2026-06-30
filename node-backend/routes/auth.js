const router = require("express").Router();
const jwt    = require("jsonwebtoken");
const User   = require("../models/User");
const auth   = require("../middleware/auth");

const sign = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: "7d" });

router.post("/register", async (req, res) => {
  try {
    const { name, email, password } = req.body;
    if (!name || !email || !password) return res.status(400).json({ message: "All fields required" });
    if (await User.findOne({ email })) return res.status(409).json({ message: "Email already registered" });
    const u = await User.create({ name, email, password });
    res.status(201).json({ token: sign(u._id), user: { id: u._id, name: u.name, email: u.email, plan: u.plan } });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.post("/login", async (req, res) => {
  try {
    const { email, password } = req.body;
    const u = await User.findOne({ email });
    if (!u || !(await u.comparePassword(password))) return res.status(401).json({ message: "Invalid credentials" });
    res.json({ token: sign(u._id), user: { id: u._id, name: u.name, email: u.email, plan: u.plan } });
  } catch (e) { res.status(500).json({ message: e.message }); }
});

router.get("/me", auth, (req, res) => {
  const { _id: id, name, email, plan } = req.user;
  res.json({ id, name, email, plan });
});

module.exports = router;
