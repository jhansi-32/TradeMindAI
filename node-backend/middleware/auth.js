const jwt = require("jsonwebtoken");
const User = require("../models/User");
module.exports = async (req, res, next) => {
  const h = req.headers.authorization;
  if (!h?.startsWith("Bearer ")) return res.status(401).json({ message: "No token" });
  try {
    const d = jwt.verify(h.split(" ")[1], process.env.JWT_SECRET);
    req.user = await User.findById(d.id).select("-password");
    next();
  } catch { res.status(401).json({ message: "Invalid token" }); }
};
