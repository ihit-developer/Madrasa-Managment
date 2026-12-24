import dotenv from 'dotenv';
dotenv.config();

import mongoose from 'mongoose';
import { connectDatabase } from '../config/database';
import { User } from '../models/User';
import { hashPassword } from '../utils/auth.utils';

const seedSuperAdmin = async (): Promise<void> => {
  const connected = await connectDatabase();
  if (!connected) {
    console.error('[Seed] Cannot seed Super Admin without a valid MONGODB_URI.');
    process.exit(1);
  }

  try {
    const existing = await User.findOne({ role: 'super_admin' });
    if (existing) {
      console.log(`[Seed] Super Admin already exists (${existing.username}). Skipping.`);
      return;
    }

    const name = process.env.SUPER_ADMIN_NAME;
    const username = process.env.SUPER_ADMIN_USERNAME?.toLowerCase();
    const email = process.env.SUPER_ADMIN_EMAIL?.toLowerCase();
    const password = process.env.SUPER_ADMIN_PASSWORD;

    if (!name || !username || !password) {
      console.error(
        '[Seed] Missing required env vars: SUPER_ADMIN_NAME, SUPER_ADMIN_USERNAME, SUPER_ADMIN_PASSWORD',
      );
      process.exit(1);
    }

    const passwordHash = await hashPassword(password);
    await User.create({
      name,
      username,
      email,
      password: passwordHash,
      role: 'super_admin',
      status: 'active',
      mustChangePassword: true,
    });

    console.log(`[Seed] Super Admin "${username}" created successfully.`);
  } finally {
    await mongoose.disconnect();
  }
};

void seedSuperAdmin();
