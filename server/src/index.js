import mongoose from 'mongoose';
import { config } from './config.js';
import { createApp } from './app.js';
import { Student } from './models/Student.js';
import { studentRepository } from './repositories/students.js';

try {
  // Public pages and the disabled API can run without a database.
  if (config.allowDevRegistration) {
    await mongoose.connect(config.mongoUri, { serverSelectionTimeoutMS: 5000 });
    await Student.init(); // Ensure unique indexes exist before accepting registrations.
  }
  const app = createApp({ repository: studentRepository, config });
  const server = app.listen(config.port, '127.0.0.1', () => console.log(`Spring Spree API: http://127.0.0.1:${config.port}`));
  async function shutdown() { server.close(async () => { await mongoose.disconnect(); process.exit(0); }); }
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
} catch {
  console.error('Unable to start the API. Check MongoDB availability and server environment configuration.');
  process.exitCode = 1;
}
