import { Router } from "express";
import Clinic from "../models/Clinic.js";
import User from "../models/User.js";
import DoctorProfile from "../models/DoctorProfile.js";
import bcrypt from "bcryptjs";
import { requireRole } from "../middleware/auth.js";

const router = Router();

router.post("/", requireRole(["clinic_admin"]), async (req, res) => {
  try {
    const { name, phoneNumber, email, address, operatingHours } = req.body;

    if (!name) {
      return res.status(400).json({ error: "Missing clinic name" });
    }

    const clinic = await Clinic.create({
      name,
      adminUser: req.user.id,
      phoneNumber: phoneNumber || "",
      email: email || "",
      address: address || {},
      operatingHours: operatingHours || []
    });

    return res.status(201).json({ clinic });
  } catch (err) {
    return res.status(500).json({ error: "Failed to create clinic" });
  }
});

router.get("/me", requireRole(["clinic_admin"]), async (req, res) => {
  try {
    const clinic = await Clinic.findOne({ adminUser: req.user.id }).lean();
    if (!clinic) {
      return res.status(404).json({ error: "Clinic not found" });
    }

    const doctors = await DoctorProfile.find({ clinic: clinic._id })
      .populate("user", "name phoneNumber email avatarUrl")
      .lean();

    return res.json({ clinic, doctors });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch clinic" });
  }
});

router.get("/:clinicId/doctors", requireRole(["clinic_admin"]), async (req, res) => {
  try {
    const clinic = await Clinic.findById(req.params.clinicId);
    if (!clinic) {
      return res.status(404).json({ error: "Clinic not found" });
    }

    if (String(clinic.adminUser) !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const doctors = await DoctorProfile.find({ clinic: clinic._id })
      .populate("user", "name phoneNumber email avatarUrl")
      .lean();

    return res.json({ doctors });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch doctors" });
  }
});

router.post("/:clinicId/doctors", requireRole(["clinic_admin"]), async (req, res) => {
  try {
    console.log(`[ADD DOCTOR] Request received for clinic: ${req.params.clinicId}`);
    console.log(`[ADD DOCTOR] Request body:`, req.body);
    console.log(`[ADD DOCTOR] Requesting user ID: ${req.user.id}`);

    const { doctorUserId } = req.body;
    
    // Validate doctorUserId
    if (!doctorUserId) {
      console.log(`[ADD DOCTOR] Error: Missing doctorUserId in request`);
      return res.status(400).json({ error: "Missing doctorUserId" });
    }
    console.log(`[ADD DOCTOR] Doctor user ID to add: ${doctorUserId}`);

    // Find clinic
    console.log(`[ADD DOCTOR] Fetching clinic with ID: ${req.params.clinicId}`);
    const clinic = await Clinic.findById(req.params.clinicId);
    
    if (!clinic) {
      console.log(`[ADD DOCTOR] Error: Clinic not found with ID: ${req.params.clinicId}`);
      return res.status(404).json({ error: "Clinic not found" });
    }
    console.log(`[ADD DOCTOR] Clinic found:`, { id: clinic._id, name: clinic.name, adminUser: clinic.adminUser });

    // Verify admin authorization
    console.log(`[ADD DOCTOR] Verifying admin authorization - Clinic admin: ${clinic.adminUser}, Request user: ${req.user.id}`);
    if (String(clinic.adminUser) !== req.user.id) {
      console.log(`[ADD DOCTOR] Error: Forbidden - User ${req.user.id} is not admin of clinic ${clinic._id}`);
      return res.status(403).json({ error: "Forbidden" });
    }
    console.log(`[ADD DOCTOR] Admin authorization verified`);

    // Find and validate doctor user
    console.log(`[ADD DOCTOR] Fetching doctor user with ID: ${doctorUserId}`);
    const doctorUser = await User.findById(doctorUserId);
    
    if (!doctorUser) {
      console.log(`[ADD DOCTOR] Error: User not found with ID: ${doctorUserId}`);
      return res.status(400).json({ error: "User is not a doctor" });
    }
    console.log(`[ADD DOCTOR] Doctor user found:`, { id: doctorUser._id, role: doctorUser.role, email: doctorUser.email });
    
    if (doctorUser.role !== "doctor") {
      console.log(`[ADD DOCTOR] Error: User ${doctorUserId} has role '${doctorUser.role}', expected 'doctor'`);
      return res.status(400).json({ error: "User is not a doctor" });
    }
    console.log(`[ADD DOCTOR] Doctor role validated`);

    // Update or create doctor profile
    console.log(`[ADD DOCTOR] Updating/creating doctor profile for user: ${doctorUserId}`);
    const profile = await DoctorProfile.findOneAndUpdate(
      { user: doctorUserId },
      { clinic: clinic._id, clinicName: clinic.name },
      { new: true, upsert: true }
    );
    console.log(`[ADD DOCTOR] Doctor profile updated/created:`, { 
      profileId: profile._id, 
      userId: profile.user, 
      clinicId: profile.clinic,
      clinicName: profile.clinicName 
    });

    console.log(`[ADD DOCTOR] Success: Doctor ${doctorUserId} added to clinic ${clinic._id}`);
    return res.json({ doctorProfile: profile });
    
  } catch (err) {
    console.error(`[ADD DOCTOR] Error occurred:`, {
      message: err.message,
      stack: err.stack,
      clinicId: req.params.clinicId,
      doctorUserId: req.body.doctorUserId
    });
    return res.status(500).json({ error: "Failed to add doctor" });
  }
});

router.post("/:clinicId/doctors/create", requireRole(["clinic_admin"]), async (req, res) => {
  try {
    const {
      name,
      phoneNumber,
      email,
      password,
      qualification,
      qualifications,
      registrationNumber,
      specializations,
      languages,
      consultationFee,
      availability,
      about,
      avatarUrl
    } = req.body;

    if (!name || !phoneNumber || !registrationNumber) {
      return res.status(400).json({ error: "Missing required fields" });
    }
    if (!email) {
      return res.status(400).json({ error: "Email is required" });
    }
    if (!password) {
      return res.status(400).json({ error: "Password is required" });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: "Password must be at least 8 characters" });
    }
    if (!specializations || specializations.length === 0) {
      return res.status(400).json({ error: "At least one specialization is required" });
    }
    if (!availability || availability.length === 0) {
      return res.status(400).json({ error: "At least one availability slot is required" });
    }
    if (!qualifications || qualifications.length === 0) {
      if (!qualification) {
        return res.status(400).json({ error: "At least one qualification is required" });
      }
    }

    const clinic = await Clinic.findById(req.params.clinicId);
    if (!clinic) {
      return res.status(404).json({ error: "Clinic not found" });
    }

    if (String(clinic.adminUser) !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const existing = await User.findOne({
      $or: [{ phoneNumber }, { email: email.toLowerCase() }]
    });
    if (existing) {
      return res.status(409).json({ error: "Doctor phone or email already exists" });
    }

    const passwordHash = await bcrypt.hash(password, 10);

    const doctorUser = await User.create({
      role: "doctor",
      phoneNumber,
      email: email.toLowerCase(),
      name,
      passwordHash,
      avatarUrl: avatarUrl || ""
    });

    const profile = await DoctorProfile.create({
      user: doctorUser._id,
      clinic: clinic._id,
      clinicName: clinic.name,
      qualifications: qualifications && qualifications.length > 0 ? qualifications : qualification ? [qualification] : [],
      registrationNumber,
      specializations: specializations || [],
      languages: languages || [],
      consultationFee: consultationFee || 0,
      availability: availability || [],
      about: about || ""
    });

    return res.status(201).json({ doctorProfile: profile });
  } catch (err) {
    console.error(err);
    if (err && err.code === 11000) {
      return res.status(409).json({ error: "Doctor phone or email already exists" });
    }
    return res.status(500).json({ error: "Failed to create doctor" });
  }
});

router.delete("/:clinicId/doctors/:doctorUserId", requireRole(["clinic_admin"]), async (req, res) => {
  try {
    const clinic = await Clinic.findById(req.params.clinicId);
    if (!clinic) {
      return res.status(404).json({ error: "Clinic not found" });
    }

    if (String(clinic.adminUser) !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const profile = await DoctorProfile.findOneAndUpdate(
      { user: req.params.doctorUserId, clinic: clinic._id },
      { clinic: null, clinicName: "" },
      { new: true }
    );

    if (!profile) {
      return res.status(404).json({ error: "Doctor not found in clinic" });
    }

    return res.json({ doctorProfile: profile });
  } catch (err) {
    return res.status(500).json({ error: "Failed to remove doctor" });
  }
});

router.patch("/:clinicId/doctors/:doctorUserId", requireRole(["clinic_admin"]), async (req, res) => {
  try {
    const clinic = await Clinic.findById(req.params.clinicId);
    if (!clinic) {
      return res.status(404).json({ error: "Clinic not found" });
    }

    if (String(clinic.adminUser) !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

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
      avatarUrl,
      isActive,
      password
    } = req.body;

    if (phoneNumber || email) {
      const existing = await User.findOne({
        _id: { $ne: req.params.doctorUserId },
        $or: [
          phoneNumber ? { phoneNumber } : null,
          email ? { email: email.toLowerCase() } : null
        ].filter(Boolean)
      });
      if (existing) {
        return res.status(409).json({ error: "Doctor phone or email already exists" });
      }
    }

    const userUpdate = {};
    if (name !== undefined) userUpdate.name = name;
    if (phoneNumber !== undefined) userUpdate.phoneNumber = phoneNumber;
    if (email !== undefined) userUpdate.email = email || undefined;
    if (avatarUrl !== undefined) userUpdate.avatarUrl = avatarUrl || "";
    if (isActive !== undefined) userUpdate.isActive = isActive;

    if (password) {
      if (password.length < 8) {
        return res.status(400).json({ error: "Password must be at least 8 characters" });
      }
      userUpdate.passwordHash = await bcrypt.hash(password, 10);
    }

    await User.findByIdAndUpdate(req.params.doctorUserId, userUpdate, { new: true });

    const profileUpdate = {};
    if (qualifications !== undefined) profileUpdate.qualifications = qualifications;
    if (registrationNumber !== undefined) profileUpdate.registrationNumber = registrationNumber;
    if (specializations !== undefined) profileUpdate.specializations = specializations;
    if (languages !== undefined) profileUpdate.languages = languages;
    if (consultationFee !== undefined) profileUpdate.consultationFee = consultationFee;
    if (availability !== undefined) profileUpdate.availability = availability;
    if (about !== undefined) profileUpdate.about = about;
    if (isActive !== undefined) profileUpdate.isActive = isActive;

    const profile = await DoctorProfile.findOneAndUpdate(
      { user: req.params.doctorUserId, clinic: clinic._id },
      profileUpdate,
      { new: true }
    );

    return res.json({ doctorProfile: profile });
  } catch (err) {
    console.error(err);
    if (err && err.code === 11000) {
      return res.status(409).json({ error: "Doctor phone or email already exists" });
    }
    return res.status(500).json({ error: "Failed to update doctor" });
  }
});

export default router;
