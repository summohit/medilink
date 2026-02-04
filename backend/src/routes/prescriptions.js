import { Router } from "express";
import Prescription from "../models/Prescription.js";
import Appointment from "../models/Appointment.js";
import { requireRole } from "../middleware/auth.js";

const router = Router();

router.post("/", requireRole(["doctor"]), async (req, res) => {
  try {
    const {
      appointmentId,
      patientId,
      doctorId,
      diagnosis,
      notes,
      medications,
      followUpInDays,
      pdfUrl,
      imageUrl
    } = req.body;

    if (!appointmentId || !patientId || !doctorId) {
      return res.status(400).json({ error: "Missing required fields" });
    }

    const appointment = await Appointment.findById(appointmentId);
    if (!appointment) {
      return res.status(404).json({ error: "Appointment not found" });
    }
    if (String(appointment.doctor) !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    const prescription = await Prescription.create({
      appointment: appointmentId,
      patient: patientId,
      doctor: doctorId,
      diagnosis: diagnosis || "",
      notes: notes || "",
      medications: medications || [],
      followUpInDays: followUpInDays || undefined,
      pdfUrl: pdfUrl || "",
      imageUrl: imageUrl || ""
    });

    return res.status(201).json({ prescription });
  } catch (err) {
    return res.status(500).json({ error: "Failed to create prescription" });
  }
});

router.patch("/:id", requireRole(["doctor"]), async (req, res) => {
  try {
    const { diagnosis, notes, medications, followUpInDays, pdfUrl, imageUrl } = req.body;
    const prescription = await Prescription.findById(req.params.id);
    if (!prescription) {
      return res.status(404).json({ error: "Prescription not found" });
    }
    if (String(prescription.doctor) !== req.user.id) {
      return res.status(403).json({ error: "Forbidden" });
    }

    if (diagnosis !== undefined) prescription.diagnosis = diagnosis;
    if (notes !== undefined) prescription.notes = notes;
    if (medications !== undefined) prescription.medications = medications;
    if (followUpInDays !== undefined) prescription.followUpInDays = followUpInDays;
    if (pdfUrl !== undefined) prescription.pdfUrl = pdfUrl || "";
    if (imageUrl !== undefined) prescription.imageUrl = imageUrl || "";

    await prescription.save();
    return res.json({ prescription });
  } catch (err) {
    return res.status(500).json({ error: "Failed to update prescription" });
  }
});

router.get("/by-appointment/:appointmentId", async (req, res) => {
  try {
    const prescription = await Prescription.findOne({ appointment: req.params.appointmentId }).lean();
    if (!prescription) {
      return res.status(404).json({ error: "Prescription not found" });
    }
    return res.json({ prescription });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch prescription" });
  }
});

router.get("/by-patient/:patientId", async (req, res) => {
  try {
    const prescriptions = await Prescription.find({ patient: req.params.patientId })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.json({ prescriptions });
  } catch (err) {
    return res.status(500).json({ error: "Failed to fetch prescriptions" });
  }
});

export default router;
