import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '@/models/User';
import { route, json, parseBody, rateLimit, ApiError } from '@/lib/api';
import { signToken, setAuthCookie } from '@/lib/auth';
import { selfUser } from '@/lib/serializers';

const schema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
});

export const POST = route(async (req) => {
  rateLimit(req, 'login', 15);
  const { email, password } = await parseBody(req, schema);
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await bcrypt.compare(password, user.password))) throw new ApiError(401, 'Invalid email or password');
  const res = json({ user: selfUser(user) });
  setAuthCookie(res, signToken(user._id));
  return res;
}, { auth: false });

export const dynamic = 'force-dynamic';
