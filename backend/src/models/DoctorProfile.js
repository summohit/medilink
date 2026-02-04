import mongoose from "mongoose";

const { Schema } = mongoose;

const DoctorProfileSchema = new Schema(
  {
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    clinic: { type: Schema.Types.ObjectId, ref: "Clinic" },
    clinicName: { type: String, trim: true },
    qualifications: [{ type: String, trim: true }],
    registrationNumber: { type: String, trim: true },
    specializations: [{ type: String, trim: true }],
    languages: [{ type: String, trim: true }],
    consultationFee: { type: Number, default: 0 },
    consultationModes: {
      type: [String],
      enum: ["video", "in_clinic"],
      default: ["video"]
    },
    about: { type: String, trim: true },
    availability: [
      {
        dayOfWeek: { type: Number, min: 0, max: 6 },
        startTime: { type: String },
        endTime: { type: String }
      }
    ],
    isActive: { type: Boolean, default: true }
  },
  { timestamps: true }
);

export default mongoose.model("DoctorProfile", DoctorProfileSchema);
