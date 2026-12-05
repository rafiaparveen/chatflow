import mongoose from 'mongoose';
import { z } from 'zod';
import User from '@/models/User';
import Report from '@/models/Report';
import { route, json, parseBody, ApiError } from '@/lib/api';

const schema = z.object({
  userId: z.string(),
  reason: z.string().trim().min(3, 'Please describe the problem').max(500),
  conversationId: z.string().optional(),
});

export const POST = route(async (req, { user }) => {
  const { userId, reason, conversationId } = await parseBody(req, schema);
  if (!mongoose.isValidObjectId(userId) || userId === String(user._id)) throw new ApiError(400, 'Invalid user');
  if (!(await User.exists({ _id: userId }))) throw new ApiError(404, 'User not found');
  await Report.create({
    reporter: user._id,
    reported: userId,
    reason,
    conversation: mongoose.isValidObjectId(conversationId) ? conversationId : undefined,
  });
  return json({ message: 'Report submitted. Thank you.' }, 201);
});

export const dynamic = 'force-dynamic';
