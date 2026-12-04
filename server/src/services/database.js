import mongoose from 'mongoose';
import { platformModels } from '../models/platform.js';
export const database = { configured: false, ready: false, transactions: false };
export async function connectDatabase(uri, { production = false, test = false } = {}) {
  database.configured = Boolean(uri);
  if (!uri) return;
  if (test && !/spring_spree_test(?:[?/_-]|$)/.test(uri)) throw new Error('Tests require a separate spring_spree_test database.');
  if (production && /spring_spree_(?:dev|test)(?:[?/_-]|$)/.test(uri)) throw new Error('Use a separate production database.');
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 7000, maxPoolSize: 20, autoIndex: false });
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  database.transactions = Boolean(hello.setName || hello.msg === 'isdbgrid');
  if (!database.transactions) throw new Error('A MongoDB replica set is required for registrations.');
  for (const model of platformModels) await model.createIndexes();
  database.ready = true;
  mongoose.connection.on('disconnected', () => { database.ready = false; });
  mongoose.connection.on('connected', () => { database.ready = database.transactions; });
}
export function requireDatabase(_req, res, next) {
  if (!database.ready) return res.status(503).json({ message: 'The database is not ready. Please try again later.', code: 'DATABASE_UNAVAILABLE' });
  next();
}
