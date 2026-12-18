import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { config } from '../config.js';
import { UserModel } from '../models/index.js';

const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD;
const name = process.env.ADMIN_NAME?.trim();
if (!email || !password || !name || password.length < 12) {
  throw new Error(
    'Set ADMIN_EMAIL, ADMIN_NAME, and an ADMIN_PASSWORD of at least 12 characters before running this command.',
  );
}

await mongoose.connect(config.MONGODB_URI);
try {
  const passwordHash = await bcrypt.hash(password, 12);
  await UserModel.findOneAndUpdate(
    { email },
    { $set: { email, name, passwordHash, role: 'admin' }, $setOnInsert: { createdAt: new Date() } },
    { upsert: true, runValidators: true, new: true },
  );
  process.stdout.write(`Administrator account ready for ${email}.\n`);
} finally {
  await mongoose.disconnect();
}
