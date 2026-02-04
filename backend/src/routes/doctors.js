import { Router } from "express";
import DoctorProfile from "../models/DoctorProfile.js";
import Clinic from "../models/Clinic.js";
import User from "../models/User.js";
import { requireRole } from "../middleware/auth.js";

const router = Router();

router.get("/me", requireRole(["doctor"]), async (req, res) => {
  try {
    const profile = await DoctorProfile.findOne({ user: req.user.id })
      .populate("user", "name phoneNumber email avatarUrl")
      .lean();

    if (!profile) {
      return res.status(404).json({ error: "Doctor profile not found" });
    }

    const clinic = profile.clinic ? await Clinic.findById(profile.clinic).lean() : null;

    return res.json({ profile, clinic });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch doctor details" });
  }
});

router.patch("/me", requireRole(["doctor"]), async (req, res) => {
  try {
    const {
      name,
      phoneNumber,
      email,
      qualifications,
      registrationNumber,
      specializations,
      languages,
      consultationFee,
      availability,
      about,
      avatarUrl
    } = req.body;

    if (phoneNumber || email) {
      const existing = await User.findOne({
        _id: { $ne: req.user.id },
        $or: [
          phoneNumber ? { phoneNumber } : null,
          email ? { email: email.toLowerCase() } : null
        ].filter(Boolean)
      });
      if (existing) {
        return res.status(409).json({ error: "Phone or email already exists" });
      }
    }

    const userUpdate = {};
    if (name !== undefined) userUpdate.name = name;
    if (phoneNumber !== undefined) userUpdate.phoneNumber = phoneNumber;
    if (email !== undefined) userUpdate.email = email || undefined;
    if (avatarUrl !== undefined) userUpdate.avatarUrl = avatarUrl || "";

    await User.findByIdAndUpdate(req.user.id, userUpdate, { new: true });

    const profileUpdate = {};
    if (qualifications !== undefined) profileUpdate.qualifications = qualifications;
    if (registrationNumber !== undefined) profileUpdate.registrationNumber = registrationNumber;
    if (specializations !== undefined) profileUpdate.specializations = specializations;
    if (languages !== undefined) profileUpdate.languages = languages;
    if (consultationFee !== undefined) profileUpdate.consultationFee = consultationFee;
    if (availability !== undefined) profileUpdate.availability = availability;
    if (about !== undefined) profileUpdate.about = about;

    const profile = await DoctorProfile.findOneAndUpdate(
      { user: req.user.id },
      profileUpdate,
      { new: true }
    ).populate("user", "name phoneNumber email avatarUrl");

    if (!profile) {
      return res.status(404).json({ error: "Doctor profile not found" });
    }

    return res.json({ profile });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update doctor profile" });
  }
});

export default router;
