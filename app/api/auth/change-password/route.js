import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '@/models/User';
import { route, json, parseBody, ApiError, rateLimit } from '@/lib/api';

const schema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters').max(100),
});

export const POST = route(async (req, { user }) => {
  rateLimit(req, 'change-pw', 10);
  const { currentPassword, newPassword } = await parseBody(req, schema);
  const u = await User.findById(user._id).select('+password');
  if (!(await bcrypt.compare(currentPassword, u.password))) throw new ApiError(400, 'Current password is incorrect');
  await User.updateOne({ _id: u._id }, { password: await bcrypt.hash(newPassword, 12) });
  return json({ message: 'Password changed' });
});

export const dynamic = 'force-dynamic';
