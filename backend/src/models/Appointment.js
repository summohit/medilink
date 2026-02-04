import mongoose from "mongoose";

const { Schema } = mongoose;

const AppointmentSchema = new Schema(
  {
    patient: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctor: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    clinic: { type: Schema.Types.ObjectId, ref: "Clinic" },
    clinicName: { type: String, trim: true },
    mode: { type: String, enum: ["video", "in_clinic"], default: "video" },
    status: {
      type: String,
      enum: ["booked", "confirmed", "completed", "cancelled", "no_show"],
      default: "booked",
      index: true
    },
    scheduledTime: { type: Date, required: true, index: true },
    symptoms: { type: String, trim: true },
    doctorNotes: { type: String, trim: true },
    jitsiRoom: { type: String, trim: true },
    paymentStatus: { type: String, enum: ["pending", "paid", "failed"], default: "pending" }
  },
  { timestamps: true }
);

export default mongoose.model("Appointment", AppointmentSchema);
