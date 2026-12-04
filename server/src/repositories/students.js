import { Student } from '../models/Student.js';

export const studentRepository = {
  create(data) { return Student.create(data); },
  findPhoto(id, tokenHash) {
    return Student.findOne({ _id: id, previewTokenHash: tokenHash, previewExpiresAt: { $gt: new Date() } })
      .select('+photo.data').lean();
  },
};
