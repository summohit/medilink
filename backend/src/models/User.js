import mongoose from "mongoose";

const { Schema } = mongoose;

const UserSchema = new Schema(
  {
    role: {
      type: String,
      enum: ["patient", "doctor", "staff", "clinic_admin", "admin", "super_admin"],
      required: true,
      index: true
    },
    phoneNumber: { type: String, required: true, unique: true, index: true },
    email: { type: String, trim: true, lowercase: true, unique: true, sparse: true },
    passwordHash: { type: String },
    firstName: { type: String, trim: true },
    lastName: { type: String, trim: true },
    avatarUrl: { type: String, trim: true },
    name: { type: String, trim: true },
    gender: { type: String, enum: ["male", "female", "other", "unknown"], default: "unknown" },
    dateOfBirth: { type: Date },
    languagePreference: { type: String, default: "en" },
    address: {
      line1: { type: String, trim: true },
      line2: { type: String, trim: true },
      city: { type: String, trim: true },
      state: { type: String, trim: true },
      postalCode: { type: String, trim: true },
      country: { type: String, trim: true, default: "IN" }
    },
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model("User", UserSchema);
