import mongoose from 'mongoose';
import { config, validateConfig } from './config.js';
import { createApp } from './app.js';
import { Student } from './models/Student.js';
import { studentRepository } from './repositories/students.js';
import { connectDatabase, database } from './services/database.js';
import { firebaseIdentity } from './services/firebase.js';

try {
  try { validateConfig(); } catch (error) { console.error(`Configuration error: ${error.message}`); process.exit(1); }
  if (config.mongoUri) {
    try { await connectDatabase(config.mongoUri, { production: config.production }); }
    catch { console.error('Database unavailable. Check MONGODB_URI, network access and replica-set configuration. Student operations remain disabled.'); await mongoose.disconnect(); }
  }
  let identity = null;
  try { identity = firebaseIdentity(config); } catch { console.error('Firebase Admin configuration is unavailable. Sign-in remains disabled.'); }
  if (database.ready && config.allowDevRegistration && !identity) await Student.createIndexes();
  const app = createApp({ repository: database.ready ? studentRepository : undefined, config, identity });
  const server = app.listen(config.port, config.host, () => console.log(`Spring Spree server: http://${config.host}:${config.port}`));
  let shuttingDown = false;
  async function shutdown() {
    if (shuttingDown) return; shuttingDown = true; database.ready = false;
    const timeout = setTimeout(() => process.exit(1), 10000); timeout.unref();
    server.close(async () => { await mongoose.disconnect(); clearTimeout(timeout); process.exit(0); });
  }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch {
  console.error('Unable to start the API. Check MongoDB availability and server environment configuration.');
  process.exitCode = 1;
}
