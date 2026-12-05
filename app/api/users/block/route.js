import mongoose from 'mongoose';
import { z } from 'zod';
import User from '@/models/User';
import Conversation from '@/models/Conversation';
import { route, json, parseBody, ApiError } from '@/lib/api';
import { pairKey, broadcastConversation } from '@/lib/chat';

const schema = z.object({ userId: z.string(), block: z.boolean() });

export const POST = route(async (req, { user }) => {
  const { userId, block } = await parseBody(req, schema);
  if (!mongoose.isValidObjectId(userId) || userId === String(user._id)) throw new ApiError(400, 'Invalid user');
  if (!(await User.exists({ _id: userId }))) throw new ApiError(404, 'User not found');
  await User.updateOne({ _id: user._id }, block ? { $addToSet: { blocked: userId } } : { $pull: { blocked: userId } });
  const me = await User.findById(user._id).select('blocked');
  const conv = await Conversation.findOne({ pairKey: pairKey(user._id, userId) });
  if (conv) await broadcastConversation(conv._id, [String(user._id), userId]);
  return json({ blocked: me.blocked.map(String) });
});

export const dynamic = 'force-dynamic';
