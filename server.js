import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import orderRoute from "./api/sendMail.js";

dotenv.config();
const app = express();

// ✅ Middlewares — must come BEFORE routes
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use("/assets", express.static("assets"));

// ✅ Routes
app.use("/api", orderRoute);

 
// ✅ Start server
app.listen(process.env.PORT || 5000, () =>
  console.log(`✅ Server running on port ${process.env.PORT || 5000}`)
);
