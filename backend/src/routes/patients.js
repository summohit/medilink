import { Router } from "express";
import User from "../models/User.js";
import { requireRole } from "../middleware/auth.js";

const router = Router();

router.get("/", requireRole(["clinic_admin", "doctor", "staff", "admin", "super_admin"]), async (req, res) => {
  try {
    const patients = await User.find({ role: "patient" })
      .sort({ createdAt: -1 })
      .limit(200)
      .lean();

    return res.json({ patients });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch patients" });
  }
});

router.patch("/:patientId", requireRole(["clinic_admin", "staff", "admin", "super_admin"]), async (req, res) => {
  try {
    const { isActive, name, phoneNumber, email } = req.body;

    if (phoneNumber || email) {
      const existing = await User.findOne({
        _id: { $ne: req.params.patientId },
        $or: [
          phoneNumber ? { phoneNumber } : null,
          email ? { email: email.toLowerCase() } : null
        ].filter(Boolean)
      });
      if (existing) {
        return res.status(409).json({ error: "Patient phone or email already exists" });
      }
    }

    const update = {};
    if (isActive !== undefined) update.isActive = isActive;
    if (name !== undefined) update.name = name;
    if (phoneNumber !== undefined) update.phoneNumber = phoneNumber;
    if (email !== undefined) update.email = email || undefined;

    const patient = await User.findByIdAndUpdate(req.params.patientId, update, { new: true }).lean();

    if (!patient) {
      return res.status(404).json({ error: "Patient not found" });
    }

    return res.json({ patient });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update patient" });
  }
});

router.post("/", requireRole(["clinic_admin", "staff", "admin", "super_admin"]), async (req, res) => {
  try {
    const { name, phoneNumber, email } = req.body;
    if (!name || !phoneNumber) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const existing = await User.findOne({
      $or: [{ phoneNumber }, email ? { email: email.toLowerCase() } : null].filter(Boolean)
    });
    if (existing) {
      return res.status(409).json({ error: "Patient phone or email already exists" });
    }

    const patient = await User.create({
      role: "patient",
      phoneNumber,
      email: email || undefined,
      name
    });

    return res.status(201).json({ patient });
  } catch (err) {
    if (err && err.code === 11000) {
      return res.status(409).json({ error: "Patient phone or email already exists" });
    }
    return res.status(500).json({ error: "Failed to create patient" });
  }
});

export default router;
