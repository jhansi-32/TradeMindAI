const mongoose = require("mongoose"), bcrypt = require("bcryptjs");
const s = new mongoose.Schema({
  name:     { type: String, required: true },
  email:    { type: String, required: true, unique: true, lowercase: true },
  password: { type: String, required: true },
  plan:     { type: String, default: "free" }
}, { timestamps: true });
s.pre("save", async function(n) { if (!this.isModified("password")) return n(); this.password = await bcrypt.hash(this.password, 12); n(); });
s.methods.comparePassword = function(p) { return bcrypt.compare(p, this.password); };
module.exports = mongoose.model("User", s);
