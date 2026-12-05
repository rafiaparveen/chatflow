import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '@/models/User';
import { route, json, parseBody, ApiError, rateLimit } from '@/lib/api';

const schema = z.object({ token: z.string().min(10), password: z.string().min(6, 'Password must be at least 6 characters').max(100) });

export const POST = route(async (req) => {
  rateLimit(req, 'reset', 10);
  const { token, password } = await parseBody(req, schema);
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  const user = await User.findOne({ resetTokenHash: hash, resetTokenExpires: { $gt: new Date() } }).select('_id');
  if (!user) throw new ApiError(400, 'Reset link is invalid or has expired');
  await User.updateOne(
    { _id: user._id },
    { password: await bcrypt.hash(password, 12), $unset: { resetTokenHash: 1, resetTokenExpires: 1 } }
  );
  return json({ message: 'Password updated. You can now log in.' });
}, { auth: false });

export const dynamic = 'force-dynamic';
