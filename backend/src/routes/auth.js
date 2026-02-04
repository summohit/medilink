import { Router } from "express";
import bcrypt from "bcryptjs";
import User from "../models/User.js";
import Clinic from "../models/Clinic.js";

const router = Router();

router.post("/register-clinic", async (req, res) => {
  try {
    const { clinicName, email, phone, password, adminName } = req.body;

    if (!clinicName || !phone || !password) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const existing = await User.findOne({
      $or: [{ phoneNumber: phone }, email ? { email } : null].filter(Boolean)
    });

    if (existing) {
      return res.status(409).json({ error: "User already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const user = await User.create({
      role: "clinic_admin",
      phoneNumber: phone,
      email: email || undefined,
      name: adminName || "Clinic Admin",
      passwordHash
    });

    const clinic = await Clinic.create({
      name: clinicName,
      adminUser: user._id,
      phoneNumber: phone,
      email: email || ""
    });

    return res.status(201).json({
      user: { id: user._id, role: user.role, name: user.name, email: user.email },
      clinic: { id: clinic._id, name: clinic.name }
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to register clinic" });
  }
});

router.post("/login", async (req, res) => {
  try {
    const { identifier, password } = req.body;
    if (!identifier || !password) {
      return res.status(400).json({ error: "Missing credentials" });
    }

    const user = await User.findOne({
      $or: [{ phoneNumber: identifier }, { email: identifier.toLowerCase() }]
    });

    if (!user || !user.passwordHash) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials" });
    }

    return res.json({
      user: { id: user._id, role: user.role, name: user.name, email: user.email }
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to login" });
  }
});

export default router;
