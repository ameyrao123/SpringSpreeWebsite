import mongoose from 'mongoose';
const { Schema, model } = mongoose;
const options = { timestamps: true, bufferCommands: false };
// Never link unverified legacy `students` documents to these accounts by email.
const account = new Schema({
  firebaseUid: { type: String, required: true, unique: true }, email: { type: String, required: true, unique: true },
  name: { type: String, default: '', maxlength: 120 }, rollNumber: { type: String, maxlength: 40 },
  phone: { type: String, default: '' }, department: { type: String, default: '' }, year: Number,
  photo: { type: Buffer, select: false },
}, options);
account.index({ rollNumber: 1 }, { unique: true, partialFilterExpression: { rollNumber: { $type: 'string' } } });
export const Account = model('Account', account, 'verified_accounts');
export function complete(p) { return Boolean(p?.name && p?.rollNumber && p?.phone && p?.department && p?.year); }
export function publicProfile(p) {
  return { id: String(p._id), name: p.name, email: p.email, rollNumber: p.rollNumber || '', phone: p.phone,
    department: p.department, year: p.year || '', complete: complete(p), hasPhoto: Boolean(p.photo) };
}
const event = new Schema({
  title: { type: String, required: true }, slug: { type: String, required: true, unique: true },
  category: { type: String, required: true }, description: String, rules: String, eligibility: String, venue: String,
  startsAt: Date, opensAt: Date, deadline: Date,
  mode: { type: String, enum: ['individual', 'team'], required: true },
  minTeamSize: { type: Number, default: 2 }, maxTeamSize: { type: Number, default: 5 },
  capacity: { type: Number, default: null }, occupied: { type: Number, default: 0 },
  registrationOpen: { type: Boolean, default: false }, published: { type: Boolean, default: false },
  archived: { type: Boolean, default: false }, featured: { type: Boolean, default: false },
  fields: [{ _id: false, key: String, label: String, required: Boolean, maxLength: Number }], revision: { type: Number, default: 0 },
}, options);
event.index({ published: 1, archived: 1, category: 1, startsAt: 1 });
event.index({ title: 'text', description: 'text' });
export const Event = model('Event', event);
const registration = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true }, leader: { type: Schema.Types.ObjectId, ref: 'Account', required: true },
  members: [{ type: Schema.Types.ObjectId, ref: 'Account' }], invitedEmails: [String], teamName: String, answers: Schema.Types.Mixed,
  status: { type: String, enum: ['pending', 'confirmed', 'declined'], required: true },
  accepted: [{ type: Schema.Types.ObjectId, ref: 'Account' }], confirmedAt: Date, requestKey: { type: String, required: true }, requestHash: String,
}, options);
registration.index({ leader: 1, requestKey: 1 }, { unique: true });
registration.index({ leader: 1, requestHash: 1 }, { unique: true, partialFilterExpression: { requestHash: { $type: 'string' } } });
registration.index({ event: 1, status: 1, createdAt: -1 });
registration.index({ members: 1, status: 1 }); registration.index({ invitedEmails: 1, status: 1 });
export const Registration = model('Registration', registration);
const participation = new Schema({
  event: { type: Schema.Types.ObjectId, ref: 'Event', required: true }, student: { type: Schema.Types.ObjectId, ref: 'Account', required: true },
  registration: { type: Schema.Types.ObjectId, ref: 'Registration', required: true },
}, options);
participation.index({ event: 1, student: 1 }, { unique: true }); participation.index({ student: 1, createdAt: -1 });
export const Participation = model('Participation', participation);
export const Content = model('Content', new Schema({ _id: { type: String, default: 'festival' }, value: Schema.Types.Mixed }, options));
const bucket = new Schema({ _id: String, hits: Number, expiresAt: Date }, { bufferCommands: false });
bucket.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
export const RateBucket = model('RateBucket', bucket);
export const platformModels = [Account, Event, Registration, Participation, Content, RateBucket];
