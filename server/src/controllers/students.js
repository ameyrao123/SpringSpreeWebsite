import { createHash, randomBytes } from 'node:crypto';
import { fileTypeFromBuffer } from 'file-type';

export const tokenHash = token => createHash('sha256').update(token).digest('hex');
const invalid = message => Object.assign(new Error(message), { status: 400 });

export function studentControllers(repository, emailDomains) {
  return {
    async register(req, res) {
      const { name, rollNumber, email } = req.body || {};
      if (![name, rollNumber, email].every(value => typeof value === 'string')) throw invalid('Name, roll number and institutional email are required.');
      const cleaned = { name: name.trim(), rollNumber: rollNumber.trim().toUpperCase(), email: email.trim().toLowerCase() };
      if (!cleaned.name || cleaned.name.length > 120 || !/^[A-Z0-9-]{1,40}$/.test(cleaned.rollNumber)) throw invalid('Please enter a valid name and roll number.');
      if (cleaned.email.length > 254 || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[^@\s]+$/.test(cleaned.email) || !emailDomains.includes(cleaned.email.split('@')[1])) {
        throw invalid('Please enter an eligible NIT Warangal institutional email address.');
      }
      let photo;
      if (req.file) {
        const detected = await fileTypeFromBuffer(req.file.buffer).catch(() => null);
        if (!detected || !['image/jpeg', 'image/png', 'image/webp'].includes(detected.mime)) throw invalid('Please upload a JPEG, PNG or WebP photograph.');
        photo = { data: req.file.buffer, contentType: detected.mime };
      }
      const token = randomBytes(32).toString('hex');
      const student = await repository.create({ ...cleaned, photo, previewTokenHash: tokenHash(token), previewExpiresAt: new Date(Date.now() + 86400000) });
      res.cookie('springSpreePreview', token, { httpOnly: true, sameSite: 'strict', path: '/api/students', maxAge: 86400000 });
      res.status(201).json({ student: { id: String(student._id), ...cleaned, hasPhoto: Boolean(photo) } });
    },
    async photo(req, res) {
      const cookie = req.headers.cookie?.split(';').map(part => part.trim()).find(part => part.startsWith('springSpreePreview='));
      const token = cookie?.slice('springSpreePreview='.length);
      if (!token || !/^[a-f0-9]{64}$/.test(token)) return res.status(401).json({ message: 'Your private ID preview session has expired. Please register again.' });
      if (!/^[a-f0-9]{24}$/i.test(req.params.id)) throw invalid('Invalid student ID.');
      const student = await repository.findPhoto(req.params.id, tokenHash(token));
      if (!student?.photo?.data) return res.status(404).json({ message: 'Photograph not found or preview session expired.' });
      res.type(student.photo.contentType).send(Buffer.from(student.photo.data));
    },
  };
}
