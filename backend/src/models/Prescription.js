import mongoose from "mongoose";

const { Schema } = mongoose;

const PrescriptionSchema = new Schema(
  {
    appointment: { type: Schema.Types.ObjectId, ref: "Appointment", required: true, unique: true },
    patient: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    doctor: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    diagnosis: { type: String, trim: true },
    notes: { type: String, trim: true },
    medications: [
      {
        name: { type: String, trim: true, required: true },
        strength: { type: String, trim: true },
        dosage: { type: String, trim: true },
        duration: { type: String, trim: true },
        instructions: { type: String, trim: true }
      }
    ],
    followUpInDays: { type: Number },
    pdfUrl: { type: String, trim: true },
    imageUrl: { type: String, trim: true }
  },
  { timestamps: true }
);

export default mongoose.model("Prescription", PrescriptionSchema);
