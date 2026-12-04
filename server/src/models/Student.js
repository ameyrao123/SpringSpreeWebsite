import mongoose from 'mongoose';

const studentSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  rollNumber: { type: String, required: true, trim: true, uppercase: true, maxlength: 40, unique: true },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254, unique: true },
  photo: { data: { type: Buffer, select: false }, contentType: String },
  previewTokenHash: { type: String, required: true, select: false },
  previewExpiresAt: { type: Date, required: true },
}, { timestamps: true, bufferCommands: false });

export const Student = mongoose.model('Student', studentSchema);
