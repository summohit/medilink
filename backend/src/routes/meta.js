import { Router } from "express";

const router = Router();

const SPECIALIZATIONS = [
  "General Medicine",
  "Pediatrics",
  "Dermatology",
  "Cardiology",
  "Orthopedics",
  "Gynecology",
  "ENT",
  "Ophthalmology",
  "Neurology",
  "Psychiatry",
  "Dentistry"
];

const LANGUAGES = [
  "English",
  "Hindi",
  "Marathi",
  "Gujarati",
  "Tamil",
  "Telugu",
  "Kannada",
  "Malayalam",
  "Bengali",
  "Punjabi",
  "Urdu"
];

const QUALIFICATIONS = [
  "MBBS",
  "MD",
  "MS",
  "BAMS",
  "BHMS",
  "BUMS",
  "DM",
  "DNB",
  "MCh"
];

router.get("/specializations", (req, res) => {
  res.json({ items: SPECIALIZATIONS });
});

router.get("/languages", (req, res) => {
  res.json({ items: LANGUAGES });
});

router.get("/qualifications", (req, res) => {
  res.json({ items: QUALIFICATIONS });
});

export default router;
