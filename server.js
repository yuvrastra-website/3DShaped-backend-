import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import orderRoute from "./api/sendMail.js";
import customizeRoute from "./api/customizeOrder.js"
dotenv.config();
const app = express();

// ✅ Middleware setup
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/assets", express.static("assets"));

// ✅ Health check route (useful for debugging)
app.get("/", (req, res) => {
  res.send("🚀 KITS Order API is running successfully!");
});

// ✅ Main API route
app.use("/api", orderRoute);
app.use("/api", customizeRoute);


// ✅ Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
