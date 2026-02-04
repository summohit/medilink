import dotenv from "dotenv";
import mongoose from "mongoose";
import User from "./models/User.js";
import DoctorProfile from "./models/DoctorProfile.js";
import Appointment from "./models/Appointment.js";
import Prescription from "./models/Prescription.js";
import Clinic from "./models/Clinic.js";

dotenv.config();

const MONGO_URI = process.env.MONGO_URI || "";

async function seed() {
  if (!MONGO_URI) {
    console.error("MONGO_URI not set. Aborting seed.");
    process.exit(1);
  }

  await mongoose.connect(MONGO_URI);

  await Promise.all([
    User.deleteMany({}),
    Clinic.deleteMany({}),
    DoctorProfile.deleteMany({}),
    Appointment.deleteMany({}),
    Prescription.deleteMany({})
  ]);

  const patient = await User.create({
    role: "patient",
    phoneNumber: "9999999991",
    name: "Asha Patel",
    languagePreference: "hi"
  });

  const clinicAdmin = await User.create({
    role: "clinic_admin",
    phoneNumber: "9999999993",
    name: "Clinic Admin",
    languagePreference: "en"
  });

  const clinic = await Clinic.create({
    name: "Rural Health Clinic",
    adminUser: clinicAdmin._id,
    phoneNumber: "9999999994",
    address: { city: "Jaipur", state: "RJ", country: "IN" }
  });

  const doctor = await User.create({
    role: "doctor",
    phoneNumber: "9999999992",
    name: "Dr. R Kumar",
    languagePreference: "en"
  });

  await DoctorProfile.create({
    user: doctor._id,
    clinic: clinic._id,
    clinicName: "Rural Health Clinic",
    qualifications: ["MBBS"],
    registrationNumber: "REG-12345",
    specializations: ["General Medicine"],
    languages: ["English", "Hindi"],
    consultationFee: 300,
    consultationModes: ["video"]
  });

  const appointment = await Appointment.create({
    patient: patient._id,
    doctor: doctor._id,
    clinic: clinic._id,
    clinicName: "Rural Health Clinic",
    scheduledTime: new Date(Date.now() + 60 * 60 * 1000),
    mode: "video",
    status: "booked",
    symptoms: "Fever and headache"
  });

  await Prescription.create({
    appointment: appointment._id,
    patient: patient._id,
    doctor: doctor._id,
    diagnosis: "Viral fever",
    notes: "Hydration and rest",
    medications: [
      {
        name: "Paracetamol",
        strength: "500mg",
        dosage: "1 tablet",
        duration: "3 days",
        instructions: "After food"
      }
    ],
    followUpInDays: 7
  });

  console.log("Seed complete");
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error("Seed failed", err);
  process.exit(1);
});
