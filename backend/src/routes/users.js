import { Router } from "express";
import User from "../models/User.js";
import bcrypt from "bcryptjs";
import { requireRole } from "../middleware/auth.js";

const router = Router();

router.get("/me", requireRole(["clinic_admin", "doctor", "patient", "staff", "admin", "super_admin"]), async (req, res) => {
  try {
    const user = await User.findById(req.user.id).lean();
    if (!user) {
      return res.status(404).json({ error: "User not found" });
    }

    return res.json({
      user: {
        id: user._id,
        role: user.role,
        name: user.name,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phoneNumber: user.phoneNumber,
        avatarUrl: user.avatarUrl
      }
    });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch user" });
  }
});

router.patch(
  "/me",
  requireRole(["clinic_admin", "doctor", "patient", "staff", "admin", "super_admin"]),
  async (req, res) => {
    try {
      const { firstName, lastName, email, phoneNumber, avatarUrl } = req.body;
      const user = await User.findByIdAndUpdate(
        req.user.id,
        { firstName, lastName, email, phoneNumber, avatarUrl },
        { new: true }
      ).lean();

      if (!user) {
        return res.status(404).json({ error: "User not found" });
      }

      return res.json({
        user: {
          id: user._id,
          role: user.role,
          name: user.name,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          phoneNumber: user.phoneNumber,
          avatarUrl: user.avatarUrl
        }
      });
    } catch (err) {
      return res.status(500).json({ error: "Failed to update user" });
    }
  }
);

router.patch(
  "/me/password",
  requireRole(["clinic_admin", "doctor", "patient", "staff", "admin", "super_admin"]),
  async (req, res) => {
    try {
      const { currentPassword, newPassword } = req.body;
      if (!currentPassword || !newPassword) {
        return res.status(400).json({ error: "Missing password fields" });
      }
      if (newPassword.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters" });
      }

      const user = await User.findById(req.user.id);
      if (!user || !user.passwordHash) {
        return res.status(404).json({ error: "User not found" });
      }

      const ok = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!ok) {
        return res.status(400).json({ error: "Current password is incorrect" });
      }

      user.passwordHash = await bcrypt.hash(newPassword, 10);
      await user.save();

      return res.json({ success: true });
    } catch (err) {
      return res.status(500).json({ error: "Failed to update password" });
    }
  }
);

export default router;
