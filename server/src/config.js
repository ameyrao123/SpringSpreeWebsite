import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';

dotenv.config({ path: fileURLToPath(new URL('../.env', import.meta.url)), quiet: true });
export const config = {
  port: Number(process.env.PORT || 8080),
  mongoUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/spring_spree_27',
  allowDevRegistration: process.env.NODE_ENV !== 'production' && process.env.ALLOW_DEV_ID_REGISTRATION === 'true',
  emailDomains: (process.env.STUDENT_EMAIL_DOMAINS || 'student.nitw.ac.in').split(',').map(value => value.trim().toLowerCase()).filter(Boolean),
};
