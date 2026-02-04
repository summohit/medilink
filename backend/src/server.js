import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";

import healthRouter from "./routes/health.js";
import appointmentsRouter from "./routes/appointments.js";
import prescriptionsRouter from "./routes/prescriptions.js";
import clinicsRouter from "./routes/clinics.js";
import doctorsRouter from "./routes/doctors.js";
import authRouter from "./routes/auth.js";
import usersRouter from "./routes/users.js";
import metaRouter from "./routes/meta.js";
import patientsRouter from "./routes/patients.js";
import { attachUser } from "./middleware/auth.js";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(attachUser);

app.use("/api/health", healthRouter);
app.use("/api/appointments", appointmentsRouter);
app.use("/api/prescriptions", prescriptionsRouter);
app.use("/api/clinics", clinicsRouter);
app.use("/api/doctors", doctorsRouter);
app.use("/api/auth", authRouter);
app.use("/api/users", usersRouter);
app.use("/api/meta", metaRouter);
app.use("/api/patients", patientsRouter);

const PORT = process.env.PORT || 4000;
const MONGO_URI = process.env.MONGO_URI || "";

async function start() {
  if (!MONGO_URI) {
    console.warn("MONGO_URI not set. Backend will run without DB connection.");
  } else {
    await mongoose.connect(MONGO_URI);
    console.log("MongoDB connected");
  }

  app.listen(PORT, () => {
    console.log(`API running on http://localhost:${PORT}`);
  });
}

start().catch((err) => {
  console.error("Failed to start server", err);
  process.exit(1);
});
