import bcrypt from 'bcryptjs';
import { z } from 'zod';
import User from '@/models/User';
import { route, json, parseBody, rateLimit, ApiError } from '@/lib/api';
import { signToken, setAuthCookie } from '@/lib/auth';
import { selfUser } from '@/lib/serializers';

const schema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(50),
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(6, 'Password must be at least 6 characters').max(100),
});

export const POST = route(async (req) => {
  rateLimit(req, 'register', 20);
  const { name, email, password } = await parseBody(req, schema);
  if (await User.findOne({ email })) throw new ApiError(409, 'This email is already registered');
  const user = await User.create({ name, email, password: await bcrypt.hash(password, 12) });
  const res = json({ user: selfUser(user) }, 201);
  setAuthCookie(res, signToken(user._id));
  return res;
}, { auth: false });

export const dynamic = 'force-dynamic';
