import { Router } from "express";
import Appointment from "../models/Appointment.js";
import User from "../models/User.js";
import DoctorProfile from "../models/DoctorProfile.js";
import { requireRole } from "../middleware/auth.js";

const router = Router();
const allowedStatuses = new Set(["booked", "confirmed", "completed", "cancelled", "no_show"]);

router.post("/", async (req, res) => {
  try {
    const {
      patientId,
      doctorId,
      scheduledTime,
      mode,
      symptoms,
      clinicName,
      clinicId
    } = req.body;

    if (!patientId || !doctorId || !scheduledTime) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const parsedTime = new Date(scheduledTime);
    if (Number.isNaN(parsedTime.getTime())) {
      return res.status(400).json({ error: "Invalid scheduledTime" });
    }

    const patient = await User.findById(patientId).lean();
    if (!patient || patient.role !== "patient") {
      return res.status(404).json({ error: "Patient not found" });
    }
    if (patient.isActive === false) {
      return res.status(400).json({ error: "Patient is inactive" });
    }

    const doctorUser = await User.findById(doctorId).lean();
    if (!doctorUser || doctorUser.role !== "doctor") {
      return res.status(404).json({ error: "Doctor not found" });
    }

    let resolvedClinicId = clinicId;
    let resolvedClinicName = clinicName || "";
    if (!resolvedClinicId) {
      const doctorProfile = await DoctorProfile.findOne({ user: doctorId }).lean();
      if (doctorProfile?.clinic) {
        resolvedClinicId = doctorProfile.clinic;
        resolvedClinicName = doctorProfile.clinicName || resolvedClinicName;
      }
    }

    const appointment = await Appointment.create({
      patient: patientId,
      doctor: doctorId,
      scheduledTime: parsedTime,
      mode: mode || "video",
      symptoms: symptoms || "",
      clinicName: resolvedClinicName,
      clinic: resolvedClinicId || undefined
    });

    return res.status(201).json({ appointment });
  } catch (err) {
    return res.status(500).json({ error: "Failed to create appointment" });
  }
});

router.get("/", async (req, res) => {
  try {
    const { patientId, doctorId, clinicId, status, from, to, limit } = req.query;
    const query = {};

    if (patientId) query.patient = patientId;
    if (doctorId) query.doctor = doctorId;
    if (clinicId) query.clinic = clinicId;
    if (status) query.status = status;
    if (from || to) {
      query.scheduledTime = {};
      if (from) query.scheduledTime.$gte = new Date(from);
      if (to) query.scheduledTime.$lte = new Date(to);
    }

    const max = Math.min(parseInt(limit || "50", 10), 200);

    const appointments = await Appointment.find(query)
      .populate("patient", "name phoneNumber")
      .populate("doctor", "name")
      .sort({ scheduledTime: 1 })
      .limit(max)
      .lean();

    return res.json({ appointments });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch appointments" });
  }
});

router.patch("/:id/status", async (req, res) => {
  try {
    const { status } = req.body;
    if (!status) {
      return res.status(400).json({ error: "Missing status" });
    }
    if (!allowedStatuses.has(status)) {
      return res.status(400).json({ error: "Invalid status" });
    }

    const appointment = await Appointment.findByIdAndUpdate(
      req.params.id,
      { status },
      { new: true }
    );

    if (!appointment) {
      return res.status(404).json({ error: "Appointment not found" });
    }

    return res.json({ appointment });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update appointment status" });
  }
});

router.patch("/:id/notes", requireRole(["doctor"]), async (req, res) => {
  try {
    const { notes } = req.body;
    const appointment = await Appointment.findById(req.params.id);
    if (!appointment) {
      return res.status(404).json({ error: "Appointment not found" });
    }
    if (String(appointment.doctor) !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }
    appointment.doctorNotes = notes || "";
    await appointment.save();
    return res.json({ appointment });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update notes" });
  }
});

export default router;
