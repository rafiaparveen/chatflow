import mongoose from 'mongoose';
import User from '@/models/User';
import { route, json, ApiError } from '@/lib/api';
import { publicUser } from '@/lib/serializers';

export const GET = route(async (req, { user, params }) => {
  if (!mongoose.isValidObjectId(params.id)) throw new ApiError(404, 'User not found');
  const u = await User.findById(params.id).select('name avatar about isOnline lastSeen privacy blocked');
  if (!u || u.blocked.some((b) => String(b) === String(user._id))) throw new ApiError(404, 'User not found');
  return json({ user: publicUser(u, user._id) });
});

export const dynamic = 'force-dynamic';
