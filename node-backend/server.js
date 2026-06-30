require("dotenv").config();
const express  = require("express");
const cors     = require("cors");
const mongoose = require("mongoose");
const app      = express();

app.use(cors()); app.use(express.json());
mongoose.connect(process.env.MONGO_URI).then(()=>console.log("✓ MongoDB")).catch(console.error);

app.use("/api/auth",      require("./routes/auth"));
app.use("/api/watchlist", require("./routes/watchlist").watchlistRouter);
app.use("/api/alerts",    require("./routes/alerts").alertsRouter);
app.use("/api/ml",        require("./routes/mlProxy"));
app.get("/", (_,res)=>res.json({service:"TradeMindAI Node API",status:"ok"}));

const PORT = process.env.PORT||5000;
app.listen(PORT, ()=>console.log(`✓ Server on :${PORT}`));
